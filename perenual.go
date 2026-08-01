package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"
)

// Typed errors so callers can decide when to fall back to the offline dataset.
var (
	ErrNoKey       = errors.New("no API key configured")
	ErrBadKey      = errors.New("the API key was rejected by Perenual")
	ErrQuota       = errors.New("daily Perenual request limit reached")
	ErrPaywalled   = errors.New("this species requires a paid Perenual tier")
	ErrUnavailable = errors.New("Perenual is unreachable")
)

// PerenualClient talks to the Perenual plant API (https://perenual.com/docs/api).
type PerenualClient struct {
	key     string
	baseURL string
	http    *http.Client
}

func NewPerenualClient(key string) *PerenualClient {
	return &PerenualClient{
		key:     key,
		baseURL: "https://perenual.com",
		http:    &http.Client{Timeout: 10 * time.Second},
	}
}

// perenualImage matches the default_image object (may be null).
type perenualImage struct {
	Thumbnail  string `json:"thumbnail"`
	SmallURL   string `json:"small_url"`
	RegularURL string `json:"regular_url"`
}

func (img *perenualImage) bestURL() string {
	if img == nil {
		return ""
	}
	for _, u := range []string{img.RegularURL, img.SmallURL, img.Thumbnail} {
		if u != "" {
			return u
		}
	}
	return ""
}

func (img *perenualImage) thumbURL() string {
	if img == nil {
		return ""
	}
	for _, u := range []string{img.Thumbnail, img.SmallURL, img.RegularURL} {
		if u != "" {
			return u
		}
	}
	return ""
}

type perenualListItem struct {
	ID             int            `json:"id"`
	CommonName     string         `json:"common_name"`
	ScientificName []string       `json:"scientific_name"`
	DefaultImage   *perenualImage `json:"default_image"`
}

type perenualBenchmark struct {
	Value json.RawMessage `json:"value"` // string or number in the wild
	Unit  string          `json:"unit"`
}

// SpeciesDetails is the subset of the details endpoint we cache onto a Plant.
type SpeciesDetails struct {
	ID             int
	CommonName     string
	ScientificName string
	Watering       string
	BenchmarkValue string
	Sunlight       []string
	CareLevel      string
	Description    string
	ImageURL       string
	ThumbnailURL   string
}

func (c *PerenualClient) get(path string, params url.Values) ([]byte, error) {
	if c == nil || c.key == "" {
		return nil, ErrNoKey
	}
	params.Set("key", c.key)
	resp, err := c.http.Get(c.baseURL + path + "?" + params.Encode())
	if err != nil {
		return nil, fmt.Errorf("%w: %v", ErrUnavailable, err)
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(io.LimitReader(resp.Body, 4<<20))
	if err != nil {
		return nil, fmt.Errorf("%w: %v", ErrUnavailable, err)
	}
	switch {
	case resp.StatusCode == http.StatusTooManyRequests:
		return nil, ErrQuota
	case resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusForbidden:
		return nil, ErrBadKey
	case resp.StatusCode >= 400 && resp.StatusCode < 500:
		lower := strings.ToLower(string(body))
		// Perenual answers 4xx with descriptive JSON: a bad key yields
		// 404 {"message":"Missing/Issue with API Key ..."}, paywalled
		// species yield an upgrade message.
		if strings.Contains(lower, "api key") {
			return nil, ErrBadKey
		}
		if strings.Contains(lower, "upgrade") {
			return nil, ErrPaywalled
		}
		return nil, fmt.Errorf("%w: HTTP %d", ErrUnavailable, resp.StatusCode)
	case resp.StatusCode != http.StatusOK:
		return nil, fmt.Errorf("%w: HTTP %d", ErrUnavailable, resp.StatusCode)
	}
	return body, nil
}

// Search queries the species list by name.
func (c *PerenualClient) Search(query string) ([]SpeciesSummary, error) {
	body, err := c.get("/api/v2/species-list", url.Values{"q": {query}})
	if err != nil {
		return nil, err
	}
	var parsed struct {
		Data []perenualListItem `json:"data"`
	}
	if err := json.Unmarshal(body, &parsed); err != nil {
		return nil, fmt.Errorf("%w: unexpected response", ErrUnavailable)
	}
	out := make([]SpeciesSummary, 0, len(parsed.Data))
	for _, item := range parsed.Data {
		sci := ""
		if len(item.ScientificName) > 0 {
			sci = item.ScientificName[0]
		}
		out = append(out, SpeciesSummary{
			Source:         "perenual",
			SpeciesID:      item.ID,
			CommonName:     item.CommonName,
			ScientificName: sci,
			ThumbnailURL:   item.DefaultImage.thumbURL(),
		})
	}
	return out, nil
}

// Details fetches full species details (used once, at add time).
func (c *PerenualClient) Details(id int) (*SpeciesDetails, error) {
	body, err := c.get("/api/v2/species/details/"+strconv.Itoa(id), url.Values{})
	if err != nil {
		return nil, err
	}
	var parsed struct {
		ID             int                `json:"id"`
		CommonName     string             `json:"common_name"`
		ScientificName []string           `json:"scientific_name"`
		Watering       string             `json:"watering"`
		Benchmark      *perenualBenchmark `json:"watering_general_benchmark"`
		Sunlight       []string           `json:"sunlight"`
		CareLevel      string             `json:"care_level"`
		Description    string             `json:"description"`
		DefaultImage   *perenualImage     `json:"default_image"`
	}
	if err := json.Unmarshal(body, &parsed); err != nil {
		return nil, fmt.Errorf("%w: unexpected response", ErrUnavailable)
	}
	d := &SpeciesDetails{
		ID:           parsed.ID,
		CommonName:   parsed.CommonName,
		Watering:     parsed.Watering,
		Sunlight:     parsed.Sunlight,
		CareLevel:    parsed.CareLevel,
		Description:  parsed.Description,
		ImageURL:     parsed.DefaultImage.bestURL(),
		ThumbnailURL: parsed.DefaultImage.thumbURL(),
	}
	if len(parsed.ScientificName) > 0 {
		d.ScientificName = parsed.ScientificName[0]
	}
	if parsed.Benchmark != nil {
		d.BenchmarkValue = string(parsed.Benchmark.Value)
	}
	return d, nil
}

// CareGuide fetches watering/sunlight care sections as extra tips text.
// Errors are swallowed by callers — this is best-effort enrichment.
func (c *PerenualClient) CareGuide(speciesID int) (string, error) {
	body, err := c.get("/api/species-care-guide-list", url.Values{"species_id": {strconv.Itoa(speciesID)}})
	if err != nil {
		return "", err
	}
	var parsed struct {
		Data []struct {
			Section []struct {
				Type        string `json:"type"`
				Description string `json:"description"`
			} `json:"section"`
		} `json:"data"`
	}
	if err := json.Unmarshal(body, &parsed); err != nil {
		return "", err
	}
	var parts []string
	for _, guide := range parsed.Data {
		for _, sec := range guide.Section {
			if sec.Description == "" {
				continue
			}
			label := strings.ToUpper(sec.Type[:1]) + sec.Type[1:]
			parts = append(parts, label+": "+sec.Description)
		}
		break // first guide is enough
	}
	return strings.Join(parts, "\n\n"), nil
}

// DownloadImage fetches an image URL into destDir and returns the stored file
// name. Best-effort: callers treat errors as non-fatal.
func (c *PerenualClient) DownloadImage(imageURL, destDir, baseName string) (string, error) {
	if imageURL == "" {
		return "", errors.New("no image url")
	}
	client := &http.Client{Timeout: 20 * time.Second}
	resp, err := client.Get(imageURL)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("HTTP %d", resp.StatusCode)
	}
	ext := strings.ToLower(filepath.Ext(strings.Split(imageURL, "?")[0]))
	switch ext {
	case ".jpg", ".jpeg", ".png", ".webp", ".gif":
	default:
		ext = ".jpg"
	}
	name := baseName + ext
	f, err := os.Create(filepath.Join(destDir, name))
	if err != nil {
		return "", err
	}
	defer f.Close()
	if _, err := io.Copy(f, io.LimitReader(resp.Body, 20<<20)); err != nil {
		os.Remove(f.Name())
		return "", err
	}
	return name, nil
}

// DeriveInterval turns Perenual's benchmark value (e.g. "5-7", sometimes
// wrapped in literal quotes) or watering word into a watering interval in days.
func DeriveInterval(benchmarkValue, wateringWord string) int {
	cleaned := strings.Map(func(r rune) rune {
		if (r >= '0' && r <= '9') || r == '-' {
			return r
		}
		return -1
	}, benchmarkValue)
	cleaned = strings.Trim(cleaned, "-")
	if cleaned != "" {
		parts := strings.SplitN(cleaned, "-", 2)
		lo, errLo := strconv.Atoi(parts[0])
		if errLo == nil {
			days := lo
			if len(parts) == 2 {
				if hi, errHi := strconv.Atoi(parts[1]); errHi == nil {
					days = (lo + hi + 1) / 2
				}
			}
			if days >= 1 {
				return days
			}
		}
	}
	switch strings.ToLower(strings.TrimSpace(wateringWord)) {
	case "frequent":
		return 3
	case "average":
		return 7
	case "minimum":
		return 14
	case "none":
		return 30
	}
	return 7
}
