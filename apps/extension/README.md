# InboxBeacon browser extension

A Chrome Manifest V3 extension.

Status: scaffold. The popup, local storage and the tracking server client are
in place. It does not track email yet: detecting Zoho Mail, adding the
tracking image when you send, fetching events and browser notifications are
not built. After installing, the popup shows "Connect a mail provider" with
the button disabled.

## What it stores and where

Everything is kept in `chrome.storage.local`, in this browser only:
preferences, tracking history, notifications, the tracking server address and
the installation credential. The extension contacts the tracking server for
the first time when an email is tracked, not on install.

## Permissions

| Permission                         | Why                                                 |
| ---------------------------------- | --------------------------------------------------- |
| `storage`                          | Keep history and preferences in this browser        |
| Host access to the tracking server | Register tokens and read events from the background |

No access to tabs, browsing history or page content is requested.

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
