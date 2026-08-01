package main

import (
	"net/http"
	"path/filepath"
	"strings"
)

// imageExtAllowed is the extension allowlist for user photos, enforced both
// at upload time and when serving.
func imageExtAllowed(name string) bool {
	switch strings.ToLower(filepath.Ext(name)) {
	case ".png", ".jpg", ".jpeg", ".webp", ".gif":
		return true
	}
	return false
}

// NewPhotoHandler serves plant photos from photosDir under /photos/<name>.
// The Wails asset server only consults this handler for paths missing from
// the embedded frontend, so it coexists with the React bundle.
func NewPhotoHandler(photosDir string) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		name, ok := strings.CutPrefix(r.URL.Path, "/photos/")
		if r.Method != http.MethodGet || !ok || name == "" {
			http.NotFound(w, r)
			return
		}
		// Reject any path traversal; stored names are always flat files.
		if filepath.Base(name) != name || !imageExtAllowed(name) {
			http.NotFound(w, r)
			return
		}
		http.ServeFile(w, r, filepath.Join(photosDir, name))
	})
}
