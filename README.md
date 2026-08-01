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

To build a redistributable, production mode package, use `wails build`.
