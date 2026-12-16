<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/logo-animated-dark.svg">
    <img src="assets/branding/logo-animated-light.svg" alt="InboxBeacon" width="320">
  </picture>
</p>

<p align="center"><strong>Know what happens after you hit send.</strong><br>
Open-source email tracking and intelligence for your inbox.</p>

---

> **Status: pre-alpha.** Nothing here tracks email yet. The interface design
> is approved and the dashboard foundation is in place, running on demo data.
> The tracking server is built and a hosted copy is running. The browser
> extension is a scaffold that does not track email yet. The browser extension and Zoho Mail integration are not built.

## What InboxBeacon is

InboxBeacon helps an individual sender understand what happens after an email
is sent: detected opens, first and last detected open times, a per-recipient
activity timeline where that is technically possible, history, browser
notifications and lightweight analytics.

It is not a CRM, an email marketing platform, a bulk sender or a sales
engagement tool.

## An honest note on accuracy

A request for a tracking image does not prove that a person read an email.
Privacy proxies, security scanners, pre-fetching and image blocking all affect
what can be detected. InboxBeacon says "detected open", flags possible
automated opens separately, and never labels an email "Read".

## Planned architecture

| Part              | Stack                                       |
| ----------------- | ------------------------------------------- |
| Browser extension | Chrome Manifest V3, TypeScript, React, Vite |
| Dashboard         | React, TypeScript, Vite, Tailwind CSS       |
| Tracking backend  | Cloudflare Workers and D1                   |
| Website           | Astro, static HTML                          |

Tracking history stays in your browser. The tracking server is designed to
hold only hashed tokens and event timestamps. Zoho Mail is the first provider;
Gmail and Outlook are planned and not implemented.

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
