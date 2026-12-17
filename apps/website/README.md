# InboxBeacon website

The site for [inboxbeacon.app](https://inboxbeacon.app): home page, docs, privacy policy and support. Built with
[Astro](https://astro.build) as static HTML. Fonts are self-hosted and there are no cookies. The only thing loaded from
another host is Cloudflare Web Analytics (cookieless visit counts), which Cloudflare adds to each page; `public/_headers`
allows it in the Content-Security-Policy.

Served at https://inboxbeacon.app by a Cloudflare Worker with static assets (`wrangler.jsonc`).

## Develop

```bash
npm install
npm run dev -w @inboxbeacon/website
```

`npm run build -w @inboxbeacon/website` writes the site to `apps/website/dist`.

## Content

- Docs pages are Markdown files in `src/content/docs`. Add a page to `src/lib/docs-nav.ts` to place it in the sidebar; a
  test checks that every page is listed once.
- The privacy policy is `src/pages/privacy.astro`. Keep it in step with `apps/extension/README.md` and
  `apps/worker/README.md`.
- Describe only what works today. Planned providers are labelled "coming soon", and a tracking image request is never
  called "read".

## Settings

| Variable                     | Meaning                                                                                                                                                                      |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PUBLIC_CHROME_STORE_URL`    | Overrides the Chrome Web Store listing that "Add to Chrome" opens (`CHROME_STORE_URL` in `src/lib/site.ts`), for a fork with its own listing. Only store links are accepted. |
| `PUBLIC_BUY_ME_A_COFFEE_URL` | The maintainer's Buy Me a Coffee page (`https://buymeacoffee.com/<name>`). Unset hides the coffee card on the home page and its footer link.                                 |

`public/_headers` sets security headers, including a Content-Security-Policy, when the site is served by Cloudflare.

## Deploy

Cloudflare Workers Builds deploys the site when `main` changes under `apps/website` or `package-lock.json`. It runs, from
the repository root:

```sh
npm run build -w @inboxbeacon/website
npm run deploy -w @inboxbeacon/website
```

`wrangler.jsonc` names the Worker (`inboxbeacon-website`) and the domains it serves. Build settings such as
`PUBLIC_BUY_ME_A_COFFEE_URL` are set as build variables on the Workers Builds trigger.
