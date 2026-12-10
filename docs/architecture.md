# Architecture

Status: Phase 2 (foundation). The UI design is approved and is the fixed
visual reference. Only the dashboard foundation exists in code so far.

## Principles

- **Local first.** Email subjects, recipients and history live in the browser.
  The tracking server stores only hashed tokens and open events.
- **No server to maintain.** Cloudflare Workers and D1, free tier first.
- **Honest tracking.** A pixel request is a detected open, never "read".
- **Provider independent core.** Zoho Mail is the first adapter; Gmail and
  Outlook must not require a rewrite.

## Repository layout

```text
apps/
  dashboard/     React + TypeScript + Vite + Tailwind CSS   (exists)
  extension/     Chrome Manifest V3 extension               (scaffold: popup, storage, server client)
  worker/        Cloudflare Worker + D1 migrations          (complete, not deployed)
packages/
  ui/            Design tokens, components, types, helpers   (exists)
assets/          Brand SVGs and extension icons
docs/            Architecture, workflow, screenshots
```

npm workspaces are used (`apps/*`, `packages/*`). `@inboxbeacon/ui` is
consumed as TypeScript source, with no build step of its own. A shared
package is added only when a second app needs the code.

## Dashboard

| Path                         | Purpose                                                                                                                                                                        |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@inboxbeacon/ui/tokens.css` | Design tokens (colour, radius, shadow, motion) for light and dark                                                                                                              |
| `@inboxbeacon/ui`            | Shared package: controls (Button, Panel, StatusBadge, Switch, Select, Tabs, Menu, Dialog, Toaster, states), logo, types, and unit-tested status, formatting and export helpers |
| `src/components/Layout.tsx`  | App shell: sidebar, top bar, mobile tab bar                                                                                                                                    |
| `src/components/states.tsx`  | Shared loading, error, empty and no-provider states                                                                                                                            |
| `src/state/store.tsx`        | App state. Currently fed by demo data                                                                                                                                          |
| `src/data/mock.ts`           | Demo data generator. Replaced by real sources in Phase 6                                                                                                                       |
| `src/pages/`                 | Screens. Dashboard, Tracking history, Email details, Notifications and Settings are ported; the rest show a "not built yet" state                                              |

Colour is applied through semantic tokens (`bg-surface`, `text-muted`,
`bg-primary`) that switch with the theme, so components do not use `dark:`
variants for colour.

### Tracking status model

| Status                  | Meaning                                                     |
| ----------------------- | ----------------------------------------------------------- |
| Detected open           | At least one request that does not look automated           |
| Possible automated open | Only requests that look like proxies, scanners or pre-fetch |
| No detected open        | No requests                                                 |
| Tracking unavailable    | The email could not carry a tracking image                  |

"Detected opens", "first" and "last" count only detected-open events.
Automated requests are shown separately and never counted as opens.

## Data flow (planned)

```text
Extension (Zoho compose) --register token--> Worker --> D1 (token hash)
Recipient mail client   --GET /open/{token}.gif--> Worker --> D1 (event)
Extension / Dashboard   --GET events (installation credential)--> Worker
Extension storage (chrome.storage.local) holds subject, recipients, token map
```

The dashboard reads history from extension storage, not from the server.

## Tracking worker

`apps/worker` holds the open pixel endpoint and the D1 schema. The tracking
logic is written against a small `Store` interface, so it is unit tested in
memory and backed by D1 in production. See `apps/worker/README.md` for what
is stored, how requests are classified and the known limits.

One worker serves every user. A user is an installation with its own
credential; every read, revoke and delete is scoped to it. Self-hosting is
the same code deployed to another Cloudflare account.

## Tooling

| Task       | Command             |
| ---------- | ------------------- |
| Develop    | `npm run dev`       |
| Type check | `npm run typecheck` |
| Lint       | `npm run lint`      |
| Test       | `npm test`          |
| Build      | `npm run build`     |
| Format     | `npm run format`    |

TypeScript strict mode, ESLint (typescript-eslint, react-hooks), Prettier,
Vitest. CI runs format check, type check, lint, test and build on every pull request.

## Decided, not yet built

- **AI client access (MCP):** planned as an optional, read-only local helper.
  Not in the first release. No remote endpoint, because history is not on the
  server.
- **Cross-device sync:** not planned without explicit approval.
