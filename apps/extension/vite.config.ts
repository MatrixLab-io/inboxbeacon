import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Entries: the popup, the dashboard page and the background service worker. The service
// worker keeps a fixed file name because manifest.json refers to it. The
// content script is built separately, see vite.content.config.ts.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5184 },
  preview: { port: 5184 },
  build: {
    rollupOptions: {
      input: {
        popup: resolve(import.meta.dirname, 'popup.html'),
        dashboard: resolve(import.meta.dirname, 'dashboard.html'),
        background: resolve(import.meta.dirname, 'src/background.ts'),
      },
      output: {
        entryFileNames: (chunk) => (chunk.name === 'background' ? 'background.js' : 'assets/[name]-[hash].js'),
      },
    },
  },
})
