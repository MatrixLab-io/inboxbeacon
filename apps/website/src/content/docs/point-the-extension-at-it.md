---
title: Point the extension at it
description: Build the extension so it uses your own tracking server instead of the hosted one.
---

## Change the address

The tracking server address is set when the extension is built. There is no setting for it in the extension yet.

1. In `apps/extension/src/api.ts`, set `DEFAULT_SERVER_URL` to your Worker's address, with no trailing slash.
2. In `apps/extension/public/manifest.json`, replace the hosted server's two addresses in `host_permissions` (`https://api.inboxbeacon.app/*` and the `workers.dev` one) with yours, followed by `/*`.
3. Rebuild with `npm run build -w @inboxbeacon/extension` and reload the extension in `chrome://extensions`.

## Existing history

The installation credential belongs to the server it was created on. After switching servers, remove and re-add the extension so it registers with your server. Removing it deletes the history kept in your browser, so export it first if you want to keep it.
