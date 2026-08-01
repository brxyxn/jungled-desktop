package main

import (
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/wailsapp/wails/v2/pkg/runtime"
)

const maxPhotoBytes = 15 << 20 // 15 MB

// App is the Wails-bound application backend.
type App struct {
	ctx     context.Context
	dataDir string
	store   *Store
	offline []OfflineSpecies

	searchMu    sync.Mutex
	searchCache map[string]SearchResult
}

// NewApp creates the app backend rooted at dataDir. Fatal setup problems are
// returned so main can refuse to start.
func NewApp(dataDir string) (*App, error) {
	store, err := OpenStore(dataDir)
	if err != nil {
		return nil, err
	}
	dataset, err := loadOfflineDataset()
	if err != nil {
		return nil, err
	}
	return &App{
		dataDir:     dataDir,
		store:       store,
		offline:     dataset,
		searchCache: map[string]SearchResult{},
	}, nil
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

// client returns a Perenual client for the configured key, or nil when no key
// is set.
func (a *App) client() *PerenualClient {
	key := strings.TrimSpace(a.store.Settings().PerenualAPIKey)
	if key == "" {
		return nil
	}
	return NewPerenualClient(key)
}

func today() string {
	return time.Now().Format("2006-01-02")
}

// SearchSpecies searches Perenual when a key is configured, falling back to
// the bundled offline dataset when the API is unavailable or no key is set.
func (a *App) SearchSpecies(query string) (SearchResult, error) {
	query = strings.TrimSpace(query)
	if query == "" {
		return SearchResult{Source: "offline", Results: []SpeciesSummary{}}, nil
	}
	cacheKey := strings.ToLower(query)
	a.searchMu.Lock()
	if cached, ok := a.searchCache[cacheKey]; ok {
		a.searchMu.Unlock()
		return cached, nil
	}
	a.searchMu.Unlock()

	var result SearchResult
	c := a.client()
	if c == nil {
		result = SearchResult{Source: "offline", Results: searchOffline(a.offline, query)}
	} else {
		found, err := c.Search(query)
		switch {
		case err == nil:
			result = SearchResult{Source: "perenual", Results: found}
		case errors.Is(err, ErrBadKey):
			result = SearchResult{
				Source:  "offline",
				Warning: "Your Perenual API key was rejected — check it in Settings. Showing the built-in catalog instead.",
				Results: searchOffline(a.offline, query),
			}
		case errors.Is(err, ErrQuota):
			result = SearchResult{
				Source:  "offline",
				Warning: "Daily Perenual request limit reached. Showing the built-in catalog instead.",
				Results: searchOffline(a.offline, query),
			}
		default:
			result = SearchResult{
				Source:  "offline",
				Warning: "Perenual is unreachable right now. Showing the built-in catalog instead.",
				Results: searchOffline(a.offline, query),
			}
		}
	}
	if result.Results == nil {
		result.Results = []SpeciesSummary{}
	}
	a.searchMu.Lock()
	a.searchCache[cacheKey] = result
	a.searchMu.Unlock()
	return result, nil
}

// AddPlant creates a tracked plant from a search selection. For Perenual
// species it fetches and caches full details; failures never block the add.
func (a *App) AddPlant(sel SpeciesSummary, nickname string) (Plant, error) {
	p := Plant{
		ID:                   newID(),
		Nickname:             strings.TrimSpace(nickname),
		Source:               sel.Source,
		SpeciesID:            sel.SpeciesID,
		SpeciesSlug:          sel.SpeciesSlug,
		CommonName:           sel.CommonName,
		ScientificName:       sel.ScientificName,
		WateringIntervalDays: 7,
		Sunlight:             []string{},
		ThumbnailURL:         sel.ThumbnailURL,
		AddedAt:              time.Now().Format(time.RFC3339),
		Photos:               []PhotoEntry{},
		WateringEvents:       []WateringEvent{},
	}

	switch sel.Source {
	case "offline":
		if sp, ok := findOffline(a.offline, sel.SpeciesSlug); ok {
			p.CommonName = sp.CommonName
			p.ScientificName = sp.ScientificName
			p.WateringIntervalDays = sp.WateringIntervalDays
			p.Sunlight = sp.Sunlight
			p.CareLevel = sp.CareLevel
			p.Description = sp.Tips
		}
	case "perenual":
		if c := a.client(); c != nil {
			if d, err := c.Details(sel.SpeciesID); err == nil {
				if d.CommonName != "" {
					p.CommonName = d.CommonName
				}
				if d.ScientificName != "" {
					p.ScientificName = d.ScientificName
				}
				p.WateringIntervalDays = DeriveInterval(d.BenchmarkValue, d.Watering)
				if d.Sunlight != nil {
					p.Sunlight = d.Sunlight
				}
				p.CareLevel = d.CareLevel
				p.Description = d.Description
				if d.ThumbnailURL != "" {
					p.ThumbnailURL = d.ThumbnailURL
				}
				// Best-effort care-guide enrichment (free for ids <= 3000).
				if p.Description == "" && sel.SpeciesID <= 3000 {
					if guide, gErr := c.CareGuide(sel.SpeciesID); gErr == nil && guide != "" {
						p.Description = guide
					}
				}
			}
			// Cache the thumbnail locally so cards render offline (best-effort).
			if p.ThumbnailURL != "" {
				if name, err := c.DownloadImage(p.ThumbnailURL, a.store.PhotoDir(), "species-"+p.ID); err == nil {
					p.ThumbnailFile = name
				}
			}
		}
	default:
		return Plant{}, fmt.Errorf("unknown species source %q", sel.Source)
	}

	if p.WateringIntervalDays < 1 {
		p.WateringIntervalDays = 1
	}
	if err := a.store.AddPlant(p); err != nil {
		return Plant{}, err
	}
	return p, nil
}

// ListPlants returns all tracked plants.
func (a *App) ListPlants() ([]Plant, error) {
	plants := a.store.Plants()
	if plants == nil {
		plants = []Plant{}
	}
	return plants, nil
}

// UpdatePlant edits nickname and watering interval.
func (a *App) UpdatePlant(id string, nickname string, intervalDays int) (Plant, error) {
	if intervalDays < 1 {
		intervalDays = 1
	}
	return a.store.MutatePlant(id, func(p *Plant) error {
		p.Nickname = strings.TrimSpace(nickname)
		p.WateringIntervalDays = intervalDays
		return nil
	})
}

// DeletePlant removes a plant and all of its files on disk.
func (a *App) DeletePlant(id string) error {
	removed, err := a.store.RemovePlant(id)
	if err != nil {
		return err
	}
	for _, photo := range removed.Photos {
		removePhotoFile(a.store.PhotoDir(), photo.FileName)
	}
	if removed.ThumbnailFile != "" {
		removePhotoFile(a.store.PhotoDir(), removed.ThumbnailFile)
	}
	return nil
}

func removePhotoFile(dir, name string) {
	if name == "" || filepath.Base(name) != name {
		return
	}
	if err := os.Remove(filepath.Join(dir, name)); err != nil && !errors.Is(err, os.ErrNotExist) {
		fmt.Fprintf(os.Stderr, "jungled: could not remove %s: %v\n", name, err)
	}
}

// MarkWatered records a watering for the given day ("" = today). Watering the
// same day twice is a no-op.
func (a *App) MarkWatered(plantID string, date string) (Plant, error) {
	if date == "" {
		date = today()
	}
	if _, err := time.Parse("2006-01-02", date); err != nil {
		return Plant{}, fmt.Errorf("invalid date %q", date)
	}
	return a.store.MutatePlant(plantID, func(p *Plant) error {
		for _, ev := range p.WateringEvents {
			if ev.Date == date {
				return nil // already recorded
			}
		}
		p.WateringEvents = append(p.WateringEvents, WateringEvent{Date: date})
		sort.Slice(p.WateringEvents, func(i, j int) bool {
			return p.WateringEvents[i].Date < p.WateringEvents[j].Date
		})
		return nil
	})
}

// UnmarkWatered removes a recorded watering (undo for misclicks).
func (a *App) UnmarkWatered(plantID string, date string) (Plant, error) {
	return a.store.MutatePlant(plantID, func(p *Plant) error {
		for i, ev := range p.WateringEvents {
			if ev.Date == date {
				p.WateringEvents = append(p.WateringEvents[:i], p.WateringEvents[i+1:]...)
				return nil
			}
		}
		return nil
	})
}

// AddPhoto opens a file picker and attaches the chosen image to the plant.
// A cancelled dialog returns the plant unchanged.
func (a *App) AddPhoto(plantID string) (Plant, error) {
	path, err := runtime.OpenFileDialog(a.ctx, runtime.OpenDialogOptions{
		Title: "Choose a photo",
		Filters: []runtime.FileFilter{
			{DisplayName: "Images (*.png;*.jpg;*.jpeg;*.webp;*.gif)", Pattern: "*.png;*.jpg;*.jpeg;*.webp;*.gif"},
		},
	})
	if err != nil {
		return Plant{}, err
	}
	if path == "" { // user cancelled
		return a.getPlant(plantID)
	}
	if !imageExtAllowed(path) {
		return Plant{}, errors.New("that file type isn't supported — choose a PNG, JPG, WEBP, or GIF")
	}
	info, err := os.Stat(path)
	if err != nil {
		return Plant{}, fmt.Errorf("could not read the file: %w", err)
	}
	if info.Size() > maxPhotoBytes {
		return Plant{}, errors.New("that image is larger than 15 MB — choose a smaller one")
	}

	name := newID() + strings.ToLower(filepath.Ext(path))
	if err := copyFile(path, filepath.Join(a.store.PhotoDir(), name)); err != nil {
		return Plant{}, fmt.Errorf("could not copy the photo: %w", err)
	}
	plant, err := a.store.MutatePlant(plantID, func(p *Plant) error {
		p.Photos = append(p.Photos, PhotoEntry{
			ID:       newID(),
			FileName: name,
			AddedAt:  time.Now().Format(time.RFC3339),
		})
		return nil
	})
	if err != nil {
		removePhotoFile(a.store.PhotoDir(), name)
		return Plant{}, err
	}
	return plant, nil
}

// DeletePhoto removes one photo from a plant (record and file).
func (a *App) DeletePhoto(plantID string, photoID string) (Plant, error) {
	var fileName string
	plant, err := a.store.MutatePlant(plantID, func(p *Plant) error {
		for i, photo := range p.Photos {
			if photo.ID == photoID {
				fileName = photo.FileName
				p.Photos = append(p.Photos[:i], p.Photos[i+1:]...)
				return nil
			}
		}
		return errors.New("photo not found")
	})
	if err != nil {
		return Plant{}, err
	}
	removePhotoFile(a.store.PhotoDir(), fileName)
	return plant, nil
}

// GetSettings returns current settings.
func (a *App) GetSettings() (Settings, error) {
	return a.store.Settings(), nil
}

// SaveSettings persists settings and clears the search cache so the new key
// takes effect immediately.
func (a *App) SaveSettings(s Settings) (Settings, error) {
	s.PerenualAPIKey = strings.TrimSpace(s.PerenualAPIKey)
	if err := a.store.SetSettings(s); err != nil {
		return Settings{}, err
	}
	a.searchMu.Lock()
	a.searchCache = map[string]SearchResult{}
	a.searchMu.Unlock()
	return s, nil
}

// TestAPIKey performs one real search with the given key and reports whether
// it works.
func (a *App) TestAPIKey(key string) (bool, error) {
	key = strings.TrimSpace(key)
	if key == "" {
		return false, errors.New("enter a key first")
	}
	c := NewPerenualClient(key)
	if _, err := c.Search("monstera"); err != nil {
		switch {
		case errors.Is(err, ErrBadKey):
			return false, errors.New("Perenual rejected this key")
		case errors.Is(err, ErrQuota):
			return false, errors.New("key works, but today's request limit is already used up")
		default:
			return false, errors.New("could not reach Perenual — check your connection")
		}
	}
	return true, nil
}

func (a *App) getPlant(id string) (Plant, error) {
	for _, p := range a.store.Plants() {
		if p.ID == id {
			return p, nil
		}
	}
	return Plant{}, ErrPlantNotFound
}

func copyFile(src, dst string) error {
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()
	out, err := os.Create(dst)
	if err != nil {
		return err
	}
	defer out.Close()
	if _, err := io.Copy(out, in); err != nil {
		os.Remove(dst)
		return err
	}
	return out.Close()
}
