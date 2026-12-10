import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Entries: the popup page, the background service worker and the Zoho Mail
// content script. The last two keep fixed file names because manifest.json
// refers to them.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5184 },
  preview: { port: 5184 },
  build: {
    rollupOptions: {
      input: {
        popup: resolve(import.meta.dirname, 'popup.html'),
        background: resolve(import.meta.dirname, 'src/background.ts'),
        'content-zoho': resolve(import.meta.dirname, 'src/content/zoho.ts'),
      },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === 'background' || chunk.name === 'content-zoho' ? `${chunk.name}.js` : 'assets/[name]-[hash].js',
      },
    },
  },
})
