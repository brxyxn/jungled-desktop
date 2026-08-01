import {defineConfig, type Plugin} from 'vite'
import react from '@vitejs/plugin-react'

// In `wails dev`, requests first go to this dev server and only fall through
// to the Go asset handler (which serves plant photos) when vite returns 404.
// Vite's SPA fallback would otherwise answer /photos/* with index.html.
function photosPassthrough(): Plugin {
  return {
    name: 'jungled-photos-passthrough',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.startsWith('/photos/')) {
          res.statusCode = 404
          res.end('handled by wails asset handler')
          return
        }
        next()
      })
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), photosPassthrough()],
})
