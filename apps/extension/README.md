# InboxBeacon browser extension

A Chrome Manifest V3 extension.

Status: early. The popup, local storage, the tracking server client and
Zoho Mail detection are in place. It does not track email yet: adding the
tracking image when you send, fetching events and browser notifications are
not built.

The extension marks Zoho Mail as connected the first time it sees your
mailbox open in a tab. It uses no Zoho API.

## What it stores and where

Everything is kept in `chrome.storage.local`, in this browser only:
preferences, tracking history, notifications, the tracking server address and
the installation credential. The extension contacts the tracking server for
the first time when an email is tracked, not on install.

## Permissions

| Permission                                                      | Why                                                                                                                |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `storage`                                                       | Keep history and preferences in this browser                                                                       |
| Host access to the tracking server                              | Register tokens and read events from the background                                                                |
| Content script on Zoho Mail (`mail.zoho.*/zm/`)                 | Notice that a signed-in mailbox is open. Reads nothing else                                                        |
| `declarativeNetRequestWithHostAccess`, host access to Zoho Mail | Stop this browser requesting your own tracking images inside Zoho Mail, so your own views are not counted as opens |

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

Open `http://localhost:5184/popup.html` to see the popup as a normal page,
using in-memory storage. Add `?demo` to preview the connected state with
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
