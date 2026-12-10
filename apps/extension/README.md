# InboxBeacon browser extension

A Chrome Manifest V3 extension.

Status: early. It detects Zoho Mail, tracks emails you send from Zoho Mail's
compose window, and fetches opens from the tracking server every minute and
when the popup opens. Detected opens raise a browser notification, following
the notification preferences.

The extension marks Zoho Mail as connected the first time it sees your
mailbox open in a tab. It uses no Zoho API.

The popup's **Open dashboard** opens the dashboard as a page of the
extension, showing the history kept in this browser. Revoking or deleting
there also revokes or deletes the tokens on the tracking server. Settings the
extension does not apply yet (for example quiet hours or automatic deletion)
are shown disabled with "Not available yet".

## How sending is tracked

The InboxBeacon icon appears in Zoho Mail's compose toolbar, before the
three-dot menu. Its dot is green when tracking is on, grey when off, and a
crossed circle when the message cannot be tracked; hovering shows which.
It follows the "Track new emails" preference and can be turned off for a
single email.

When you press Send with tracking on, the extension adds a 1x1 image to the
end of the message, and not before, so drafts do not carry it. Once the
compose window closes, the email is saved to history in this browser and its
token is registered with the tracking server by hash. Subject, sender and
recipients are not sent anywhere.

Known limits:

- Zoho Mail does not document its page structure. If Zoho changes it, the
  icon disappears and emails are sent untracked rather than broken.
- One image per message: with several recipients an open cannot be attributed.
- "Send Later" is not tracked.
- Plain text messages cannot carry an image and are saved as "Tracking
  unavailable".
- If the compose window stays open for more than 20 seconds after Send (for
  example while a confirmation is showing), the image is removed and the
  email goes out untracked and unrecorded.
- Replies, forwards and the pop-out compose window have not been verified.

## What it stores and where

Everything is kept in `chrome.storage.local`, in this browser only:
preferences, tracking history, notifications, the tracking server address and
the installation credential. The extension contacts the tracking server for
the first time when an email is tracked, not on install.

## Permissions

| Permission                                                      | Why                                                                                                                                                                                                        |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `storage`                                                       | Keep history and preferences in this browser                                                                                                                                                               |
| `alarms`                                                        | Fetch new opens from the tracking server once a minute                                                                                                                                                     |
| `notifications`                                                 | Show a browser notification when an open is detected                                                                                                                                                       |
| Host access to the tracking server                              | Register tokens and read events from the background                                                                                                                                                        |
| Content script on Zoho Mail (`mail.zoho.*/zm/`)                 | Notice that a signed-in mailbox is open, show the tracking control and add the tracking image in the compose window. Reads the compose window only: sender, recipients and subject of the email being sent |
| `declarativeNetRequestWithHostAccess`, host access to Zoho Mail | Stop this browser requesting your own tracking images inside Zoho Mail, so your own views are not counted as opens                                                                                         |

Chrome describes the Zoho Mail access as "read and change your data" on
those sites. No access to other sites, tabs or browsing history is requested.

## Build and load

```bash
npm install
npm run build -w @inboxbeacon/extension
```

Then in Chrome: open `chrome://extensions`, turn on Developer mode, choose
**Load unpacked** and select `apps/extension/dist`.

## Develop

```bash
npm run dev -w @inboxbeacon/extension
```

Open `http://localhost:5184/popup.html` (or `dashboard.html`) to see the
popup or the dashboard as a normal page, using in-memory storage. Add `?demo` to preview the connected state with
sample data. The sample data exists only in development and is not included
in the built extension.

## Tracking server

`src/api.ts` is the client. It defaults to the hosted worker and is tested
against the worker's own request handler in
`apps/worker/src/client-contract.test.ts`, so a change to either side that
breaks the contract fails the tests.

## Your own views

Zoho Mail loads images straight from their address, including in the compose
editor and in your Sent folder. The extension blocks requests for its
tracking images when they come from a Zoho Mail page in this browser. Opening
your own sent mail on a phone or in another browser is still counted.
