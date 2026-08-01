package main

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"strings"
)

//go:embed data/houseplants.json
var houseplantsJSON []byte

// OfflineSpecies is one entry of the bundled fallback dataset, used when no
// Perenual API key is configured or the API is unreachable.
type OfflineSpecies struct {
	Slug                 string   `json:"slug"`
	CommonName           string   `json:"commonName"`
	ScientificName       string   `json:"scientificName"`
	WateringIntervalDays int      `json:"wateringIntervalDays"`
	Sunlight             []string `json:"sunlight"`
	CareLevel            string   `json:"careLevel"`
	Tips                 string   `json:"tips"`
}

func loadOfflineDataset() ([]OfflineSpecies, error) {
	var out []OfflineSpecies
	if err := json.Unmarshal(houseplantsJSON, &out); err != nil {
		return nil, fmt.Errorf("bundled dataset is invalid: %w", err)
	}
	return out, nil
}

// searchOffline does a case-insensitive substring match against common and
// scientific names, capped at 25 results.
func searchOffline(dataset []OfflineSpecies, query string) []SpeciesSummary {
	q := strings.ToLower(strings.TrimSpace(query))
	var out []SpeciesSummary
	if q == "" {
		return out
	}
	for _, sp := range dataset {
		if strings.Contains(strings.ToLower(sp.CommonName), q) ||
			strings.Contains(strings.ToLower(sp.ScientificName), q) {
			out = append(out, SpeciesSummary{
				Source:         "offline",
				SpeciesSlug:    sp.Slug,
				CommonName:     sp.CommonName,
				ScientificName: sp.ScientificName,
			})
			if len(out) >= 25 {
				break
			}
		}
	}
	return out
}

func findOffline(dataset []OfflineSpecies, slug string) (OfflineSpecies, bool) {
	for _, sp := range dataset {
		if sp.Slug == slug {
			return sp, true
		}
	}
	return OfflineSpecies{}, false
}
