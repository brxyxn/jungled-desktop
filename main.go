package main

import (
	"embed"
	"os"
	"path/filepath"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
)

//go:embed all:frontend/dist
var assets embed.FS

// resolveDataDir picks where the store and photos live. JUNGLED_DATA_DIR
// overrides for dev/testing.
func resolveDataDir() string {
	if dir := os.Getenv("JUNGLED_DATA_DIR"); dir != "" {
		return dir
	}
	base, err := os.UserConfigDir()
	if err != nil {
		base = "."
	}
	return filepath.Join(base, "Jungled")
}

func main() {
	dataDir := resolveDataDir()
	app, err := NewApp(dataDir)
	if err != nil {
		println("Jungled failed to start:", err.Error())
		os.Exit(1)
	}

	err = wails.Run(&options.App{
		Title:     "Jungled",
		Width:     1100,
		Height:    780,
		MinWidth:  900,
		MinHeight: 600,
		AssetServer: &assetserver.Options{
			Assets:  assets,
			Handler: NewPhotoHandler(filepath.Join(dataDir, "photos")),
		},
		BackgroundColour: &options.RGBA{R: 250, G: 250, B: 247, A: 1},
		OnStartup:        app.startup,
		Bind: []interface{}{
			app,
		},
	})

	if err != nil {
		println("Error:", err.Error())
	}
}
