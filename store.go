package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"sync"
	"time"
)

// Store is a mutex-guarded JSON file store. Every mutation persists
// atomically (write temp file, then rename).
type Store struct {
	mu       sync.Mutex
	path     string
	photoDir string
	data     StoreData
}

// ErrPlantNotFound is returned when a plant id does not exist.
var ErrPlantNotFound = errors.New("plant not found")

// OpenStore loads (or initializes) the store under dataDir and ensures the
// photos directory exists.
func OpenStore(dataDir string) (*Store, error) {
	photoDir := filepath.Join(dataDir, "photos")
	if err := os.MkdirAll(photoDir, 0o755); err != nil {
		return nil, fmt.Errorf("create data dir: %w", err)
	}
	s := &Store{
		path:     filepath.Join(dataDir, "jungled.json"),
		photoDir: photoDir,
		data:     StoreData{Version: 1},
	}
	raw, err := os.ReadFile(s.path)
	switch {
	case errors.Is(err, os.ErrNotExist):
		// first run: start empty
	case err != nil:
		return nil, fmt.Errorf("read store: %w", err)
	default:
		if jsonErr := json.Unmarshal(raw, &s.data); jsonErr != nil {
			// Corrupt store: keep the bad file aside and start fresh rather than crash.
			backup := s.path + ".bad-" + time.Now().Format("20060102-150405")
			_ = os.Rename(s.path, backup)
			s.data = StoreData{Version: 1}
			fmt.Fprintf(os.Stderr, "jungled: store file was corrupt (%v); moved to %s\n", jsonErr, backup)
		}
	}
	if s.data.Version == 0 {
		s.data.Version = 1
	}
	return s, nil
}

// PhotoDir returns the directory where photo files live.
func (s *Store) PhotoDir() string { return s.photoDir }

// save writes the store to disk. Callers must hold s.mu.
func (s *Store) save() error {
	raw, err := json.MarshalIndent(s.data, "", "  ")
	if err != nil {
		return err
	}
	tmp := s.path + ".tmp"
	if err := os.WriteFile(tmp, raw, 0o644); err != nil {
		return err
	}
	return os.Rename(tmp, s.path)
}

// Settings returns a copy of the current settings.
func (s *Store) Settings() Settings {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.data.Settings
}

// SetSettings replaces the settings and persists.
func (s *Store) SetSettings(settings Settings) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.data.Settings = settings
	return s.save()
}

// Plants returns a deep-enough copy of all plants (slice copied; callers
// treat plants as read-only snapshots).
func (s *Store) Plants() []Plant {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := make([]Plant, len(s.data.Plants))
	copy(out, s.data.Plants)
	return out
}

// AddPlant appends a plant and persists.
func (s *Store) AddPlant(p Plant) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.data.Plants = append(s.data.Plants, p)
	return s.save()
}

// MutatePlant applies fn to the plant with the given id, persists, and
// returns the updated plant.
func (s *Store) MutatePlant(id string, fn func(*Plant) error) (Plant, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i := range s.data.Plants {
		if s.data.Plants[i].ID == id {
			if err := fn(&s.data.Plants[i]); err != nil {
				return Plant{}, err
			}
			if err := s.save(); err != nil {
				return Plant{}, err
			}
			return s.data.Plants[i], nil
		}
	}
	return Plant{}, ErrPlantNotFound
}

// RemovePlant deletes the plant with the given id, persists, and returns the
// removed plant (so the caller can clean up its files).
func (s *Store) RemovePlant(id string) (Plant, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i := range s.data.Plants {
		if s.data.Plants[i].ID == id {
			removed := s.data.Plants[i]
			s.data.Plants = append(s.data.Plants[:i], s.data.Plants[i+1:]...)
			if err := s.save(); err != nil {
				return Plant{}, err
			}
			return removed, nil
		}
	}
	return Plant{}, ErrPlantNotFound
}
