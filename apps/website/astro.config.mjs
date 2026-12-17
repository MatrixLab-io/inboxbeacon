import { defineConfig } from 'astro/config'

// Static site for inboxbeacon.app. No server code, no cookies. The only third-party request is Cloudflare Web Analytics,
// which Cloudflare injects at the edge (allowed in public/_headers).
export default defineConfig({
  site: 'https://inboxbeacon.app',
  trailingSlash: 'always',
  markdown: { syntaxHighlight: false },
  // Keep every script in its own file, so the Content-Security-Policy in public/_headers can stay at script-src 'self'.
  vite: { build: { assetsInlineLimit: 0 } },
})
