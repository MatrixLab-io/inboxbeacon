# Chrome Web Store listing

Everything the Chrome Web Store developer dashboard asks for, field by field.
Copy each block into the matching field. Keep it in step with the extension
(`apps/extension`), its README and the privacy policy
(`apps/website/src/pages/privacy.astro`).

Wording rules: "detected open", "possible automated open", "no detected
open", "tracking unavailable". Never "Read". Zoho Mail only; Gmail and
Outlook only as "coming soon".

## Package

Upload a zip of `apps/extension/dist` after `npm run build -w @inboxbeacon/extension`.
The zip's root must contain `manifest.json`.

## Store listing tab

**Name** (from the manifest): `InboxBeacon`

**Summary** (132 characters max; this one is 122):

```
Email open tracking for Zoho Mail. Detected opens, honestly labelled; history stays in your browser. Free and open source.
```

The manifest's `description` field is what Chrome shows under the name.
Update it to the summary above in the same release if the two should match.

**Description:**

```
InboxBeacon shows you when the emails you send from Zoho Mail are opened, without pretending to know more than it does.

HOW IT WORKS
When you press Send in Zoho Mail, InboxBeacon adds a small tracking image to the end of the message. When a recipient's mail app loads that image, the tracking server records the time. InboxBeacon fetches those events and shows them in the popup and the dashboard.

HONEST STATUSES
A tracking image request is a strong signal, not proof that someone read your email. So InboxBeacon never says "Read". Every email shows one of:
• Detected open: the tracking image was requested.
• Possible automated open: the request looks like a mail security scanner, proxy or pre-fetch.
• No detected open: the image has not been requested. The email may still have been read with images turned off.
• Tracking unavailable: the email could not carry an image, for example plain text.

WHAT YOU GET
• A tracking switch in the Zoho Mail compose window: a green dot means the email will be tracked; click to turn it off for that email.
• Your own views in Zoho Mail, in this browser, are not counted as opens.
• Browser notifications on the first detected open, or on every open.
• A dashboard with opens per day, tracking history with search and filters, and a timeline for each email.
• Stop tracking or delete any email at any time. Export your history as CSV or JSON.

PRIVATE BY DESIGN
• Subjects, recipients and message text stay in your browser. They are never sent to the tracking server.
• The tracking server stores a hash of each email's token, the time each image request arrived and whether it looked automated. No IP addresses, no browser or location details.
• Tracking tokens expire after 90 days.
• No account, no advertising, no analytics.

OPEN SOURCE
InboxBeacon is free and open source under the MIT license. Use the hosted tracking server, or deploy your own to Cloudflare's free tier.
Source: https://github.com/MatrixLab-io/inboxbeacon
Docs: https://inboxbeacon.app/docs/

LIMITS
• Zoho Mail only for now. Gmail and Outlook are coming soon.
• With several recipients in one email, an open cannot be attributed to a person.
• Recipients who turn off remote images will not show detected opens.
```

**Category:** Communication (if the dashboard offers it; otherwise Productivity).

**Language:** English.

**Graphic assets** (all in this folder, exact sizes, no transparency):

| Field | File |
| --- | --- |
| Store icon, 128×128 | `../icons/icon-128.png` |
| Screenshots, 1280×800, in this order | `screenshot-1-popup.png`, `screenshot-2-dashboard.png`, `screenshot-3-history.png`, `screenshot-4-details.png`, `screenshot-5-compose.png` |
| Small promo tile, 440×280 | `promo-small-440x280.png` |
| Marquee promo tile, 1400×560 (optional) | `promo-marquee-1400x560.png` |

Screenshots 1 to 4 show the extension's popup and dashboard with sample data
(the dashboard marks it "Demo data"). Screenshot 5 shows the real control in
Zoho Mail's compose window.

**Official URL / homepage:** `https://inboxbeacon.app`

**Support URL:** `https://inboxbeacon.app/support/`

## Privacy practices tab

**Single purpose:**

```
InboxBeacon tracks whether emails the user sends from Zoho Mail are opened: it adds a tracking image when the user sends an email and shows when that image is requested.
```

**Permission justifications:**

| Permission | Justification |
| --- | --- |
| `storage` | Keeps the user's tracking history, notifications and settings in the browser. This data is not sent anywhere. |
| `alarms` | Checks the tracking server for new open events once a minute, so notifications arrive without the popup being open. |
| `notifications` | Shows a browser notification when an open is detected, following the user's notification settings. |
| `declarativeNetRequestWithHostAccess` | Blocks requests for the user's own tracking images when they come from a Zoho Mail page, so viewing one's own sent email or draft is not recorded as an open. The rule applies only to the tracking server's image addresses, only for requests made by Zoho Mail pages. |
| Host permission: `https://api.inboxbeacon.app/*` | The tracking server: registers tracking tokens (as hashes) and reads open events. |
| Host permission: `https://inboxbeacon-worker.imtiazepu-official.workers.dev/*` | The same tracking server's original address. Emails sent before it moved to api.inboxbeacon.app carry images on it, so the block rule above must cover it too. |
| Host permissions: Zoho Mail (`mail.zoho.com`, `.eu`, `.in`, `.com.au`, `.jp`, `zohocloud.ca`, `.com.cn`, `.ae`, `.sa`) | Content script in the Zoho Mail compose window: shows the tracking control, adds the tracking image when the user presses Send, and reads the sender, recipients and subject of that email to show them in the local history. Also needed for the block rule above. No other sites are accessed. |

**Remote code:** No, I am not using remote code. All JavaScript is bundled in
the package.

**Data usage.** What the extension handles:

- Read in the Zoho Mail compose window and kept only in the browser: the
  sender, recipients (names and email addresses) and subject of each tracked
  email.
- Sent to the tracking server: a random installation credential, SHA-256
  hashes of tracking tokens and the chosen expiry. No email content, subjects
  or addresses.

Google's form asks what the extension "collects". The data above never
leaves the browser except as hashes, but the extension does read names, email
addresses and subjects. Ticking **Personally identifiable information** and
**Personal communications** is the cautious choice and matches what the
extension reads; this is the maintainer's call.

Certify all three statements:

- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL:** `https://inboxbeacon.app/privacy/`

## Distribution tab

- Visibility: Public (or Unlisted for a soft launch).
- Regions: All regions.
- Publisher: declared as a non-trader.

## Regenerating the images

The screenshots were taken from the development previews with sample data:
`npm run dev -w @inboxbeacon/extension` (`/popup.html?demo`) and
`npm run dev -w @inboxbeacon/dashboard` (`/`, `/history`, `/history/<id>`),
at 2× scale, then framed at 1280×800 with the website's colours and fonts.
