import { defineConfig } from 'astro/config'

// Static site for inboxbeacon.app. No server code, no analytics, no third-party requests.
export default defineConfig({
  site: 'https://inboxbeacon.app',
  trailingSlash: 'always',
  redirects: { '/docs': '/docs/introduction/' },
  markdown: { syntaxHighlight: false },
  // Keep every script in its own file, so the Content-Security-Policy in public/_headers can stay at script-src 'self'.
  vite: { build: { assetsInlineLimit: 0 } },
})
