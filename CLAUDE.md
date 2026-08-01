# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Jungled is a plant-tracking desktop app that helps users take care of their plants (watering
schedules, plant health, and care reminders). It's a Wails v2 desktop app: Go backend (`main.go`,
`app.go`) + React 19 / TypeScript / Vite frontend in `frontend/`. Currently unmodified template
scaffolding (the `Greet` method in `app.go` and its usage in `frontend/src/App.tsx` are template
samples, not real functionality).

## Commands

- `wails dev` — run the app with hot reload (also serves a dev endpoint at `http://localhost:34115` for calling Go methods from browser devtools).
- `wails build` — build the production desktop binary.
- `cd frontend && npm run build` — frontend-only build (`tsc && vite build`); runs automatically as part of `wails build`.
- `cd frontend && npm run dev` — frontend-only dev server; normally invoked via `wails dev`, not directly.
- `cd frontend && npm run lint` — ESLint over the frontend (flat config in `frontend/eslint.config.js`).
- `go vet ./...` — Go static checks (no `golangci-lint` installed; this is the baseline check).

No test runner is configured in this project.

## Gotchas

- The **Wails CLI** is a separate prerequisite, not installed by `npm install` or `go mod`: `go install github.com/wailsapp/wails/v2/cmd/wails@latest`. It's already installed at `~/go/bin/wails` in this environment.
- `frontend/wailsjs/` is **auto-generated** by Wails from the Go bindings in `app.go` (Go↔JS bridge code). Never hand-edit it — add/change methods on the `App` struct in `app.go` and let Wails regenerate bindings via `wails dev` or `wails build`.
- `main.go` embeds `frontend/dist` via `//go:embed all:frontend/dist`. That directory is gitignored and must exist (i.e. the frontend must be built) before `go build` will succeed directly; `wails build`/`wails dev` handle this ordering automatically, but a raw `go build` will not.
