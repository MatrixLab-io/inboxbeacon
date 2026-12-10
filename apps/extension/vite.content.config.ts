import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// Content scripts cannot load other files, so this one is built on its own
// into a single self-contained script, after the main build.
export default defineConfig({
  publicDir: false,
  build: {
    emptyOutDir: false,
    lib: {
      entry: resolve(import.meta.dirname, 'src/content/zoho.ts'),
      formats: ['iife'],
      name: 'InboxBeaconZoho',
      fileName: () => 'content-zoho.js',
    },
  },
})
