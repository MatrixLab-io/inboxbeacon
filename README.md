<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/logo-animated-dark.svg">
    <img src="assets/branding/logo-animated-light.svg" alt="InboxBeacon" width="320">
  </picture>
</p>

<p align="center"><strong>Know what happens after you hit send.</strong><br>
Open-source email tracking and intelligence for your inbox.</p>

---

> **Status:** available on the
> [Chrome Web Store](https://chromewebstore.google.com/detail/inboxbeacon/kogfenjomjgdpgnbbgcfbbgmajbendni).
> InboxBeacon works with **Zoho Mail on the web, in desktop Chrome**. Gmail and
> Outlook are coming soon. Zoho Mail's desktop and mobile apps are not supported.

## Get started

1. [Add InboxBeacon to Chrome](https://chromewebstore.google.com/detail/inboxbeacon/kogfenjomjgdpgnbbgcfbbgmajbendni). It's free and needs no account.
2. Connect Zoho Mail: choose the beacon icon in the Chrome toolbar, then **Connect Zoho Mail**. You do this once.
3. Send an email from Zoho Mail as usual. Tracking is on by default and can be turned off for any email from the compose window.
4. When an open is detected, you get a browser notification and the email's status changes.

The [step-by-step guide](https://inboxbeacon.app/docs/introduction/) covers
each step, and [inboxbeacon.app](https://inboxbeacon.app) has the rest.

## What InboxBeacon is

InboxBeacon helps an individual sender understand what happens after an email
is sent. For each tracked email it shows one of three statuses (**Detected
open**, **Possible automated open** or **No detected open**), a timeline of
detected opens, and a browser notification when an open is detected. Your
tracking history is kept in your browser, with CSV and JSON export.

It is not a CRM, an email marketing platform, a bulk sender or a sales
engagement tool.

## An honest note on accuracy

A request for a tracking image does not prove that a person read an email.
Privacy proxies, security scanners, pre-fetching and image blocking all affect
what can be detected. InboxBeacon says "detected open", flags possible
automated opens separately, and never labels an email "Read".

## Architecture

| Part              | Stack                                       |
| ----------------- | ------------------------------------------- |
| Browser extension | Chrome Manifest V3, TypeScript, React, Vite |
| Dashboard         | React, TypeScript, Vite, Tailwind CSS       |
| Tracking backend  | Cloudflare Workers and D1                   |
| Website           | Astro, static HTML                          |

Subjects, recipients and tracking history stay in your browser. The tracking
server stores a hash of each email's token and the time each image request
arrived; the [privacy policy](https://inboxbeacon.app/privacy/) lists
everything. Zoho Mail is the first provider; Gmail and Outlook are coming soon.

You can run your own tracking server: see
[Deploy your own server](https://inboxbeacon.app/docs/deploy-your-own-server/).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening an issue or pull
request. The short version: **one issue, one branch, one pull request, one
feature.** Automated checks enforce this.

- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security policy](SECURITY.md)
- [Branching and review workflow](docs/workflow.md)
- [Architecture](docs/architecture.md)

## Supporting the project

InboxBeacon is free. If a maintainer support link is configured for a build
(`VITE_BUY_ME_A_COFFEE_URL`), it appears in the dashboard. No feature depends
on donating.

## License

[MIT](LICENSE) © MatrixLab
