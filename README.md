# Jungled

## About

Jungled is a desktop app for tracking and caring for your plants. Add plants by searching a
species database, upload photos to track growth over time, and — most importantly — see on a
calendar exactly when each plant needs water next.

**Features**

- **Add plants by search** — powered by the free [Perenual plant API](https://perenual.com/docs/api)
  (watering guidance, sunlight, care tips, photos). Works fully offline too, via a built-in
  catalog of ~75 common houseplants when no API key is configured.
- **Watering calendar** — month view showing overdue plants (always surfaced on today), plants
  due today, the projected schedule ahead, and past watering history. One-click "Water" marks a
  plant watered; the next due date is recomputed from its interval.
- **Per-plant care info** — watering interval (auto-derived from the API, editable), sunlight,
  care level, and tips, all cached locally when the plant is added so daily use makes zero API
  calls.
- **Photos & gallery** — attach photos to any plant and browse every photo across plants in a
  gallery with a lightbox.
- All data (plants, photos, watering history) is stored locally under your user config
  directory (`~/Library/Application Support/Jungled` on macOS) and never leaves your machine.

**Optional: Perenual API key.** Get a free key at [perenual.com](https://perenual.com)
(100 requests/day) and paste it into *Settings* inside the app to search the full species
database instead of the built-in catalog.

Built with [Wails v2](https://wails.io) (Go backend) and React 19/TypeScript/Vite (frontend).

## Live Development

To run in live development mode, run `wails dev` in the project directory. This will run a Vite development
server that will provide very fast hot reload of your frontend changes. If you want to develop in a browser
and have access to your Go methods, there is also a dev server that runs on http://localhost:34115. Connect
to this in your browser, and you can call your Go code from devtools.

Set `JUNGLED_DATA_DIR=/some/path` to point the app at an alternate data directory (useful for
testing with scratch data).

## Building

To build a redistributable, production mode package, use `wails build` or `make build`.

### macOS DMG

Run `./scripts/create-dmg.sh --help` for custom application, output, and volume-name options.

There are two ways to build a redistributable, production mode package:

1. Run `make build && make dmg` to build the application bundle and create a DMG.
2. Wails produces the macOS application bundle in `build/bin`. To build a universal application and
   package it in a DMG containing both `Jungled.app` and an `Applications` link, run the script which
   uses the tool hdiutil:
   1. ```sh
      ./scripts/create-dmg.sh
      ```
   2. If the application has already been signed or notarized,
      package that existing bundle without rebuilding it:
      ```sh
      ./scripts/create-dmg.sh --skip-build
      ```
3. Alternatively use [create-dmg](https://github.com/create-dmg/create-dmg) if already installed:
   1. `make dmg` would do it.
   2. Or customize the command:
      ```sh 
      create-dmg \
        --volname "Jungled Installer" \
        --volicon "build/assets/appicon.icns" \
        --background "build/assets/background.jpg" \
        --window-pos 200 120 \
        --window-size 800 500 \
        --icon-size 100 \
        --icon "Jungled.app" 200 190 \
        --hide-extension "Jungled.app" \
        --app-drop-link 600 190 \
        "build/bin/Jungled.dmg" \
        "build/bin/"
      ```
