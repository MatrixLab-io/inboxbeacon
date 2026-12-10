---
title: Install the extension
description: InboxBeacon runs in Chrome on your computer. Installing takes a few minutes and needs no account.
---

## From the Chrome Web Store

InboxBeacon isn't in the Chrome Web Store yet. Until it is, install it from GitHub as described below. This page will link to the listing once it's published.

## From GitHub

Build the extension from the source code, then load it into Chrome. You need [Node.js](https://nodejs.org) 22 or later.

```
git clone https://github.com/MatrixLab-io/inboxbeacon
cd inboxbeacon && npm install
npm run build -w @inboxbeacon/extension
```

Then load it:

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** in the top right corner.
3. Choose **Load unpacked** and select the `apps/extension/dist` folder.
4. Choose the puzzle icon next to the address bar, then the pin next to InboxBeacon, so the beacon icon stays in the toolbar.

> An unpacked extension doesn't update itself. To get a new version, pull and rebuild, then choose the reload icon on the extension's card in `chrome://extensions`.

## Check it's working

Choose the beacon icon in the toolbar. The popup opens and asks you to connect a mail provider. [Connect Zoho Mail](/docs/connect-zoho-mail/) is next.
