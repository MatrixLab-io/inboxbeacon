---
title: 'Step 1: Install the extension'
description: Add InboxBeacon to Chrome from the Chrome Web Store. It takes a minute and needs no account.
---

## Add it to Chrome

1. On your computer, open [InboxBeacon in the Chrome Web Store](https://chromewebstore.google.com/detail/inboxbeacon/kogfenjomjgdpgnbbgcfbbgmajbendni) in Chrome.
2. Choose **Add to Chrome**.
3. Chrome asks you to confirm and lists what the extension can access. Choose **Add extension**. [Extension permissions](/docs/extension-permissions/) explains each one.
4. Chrome confirms that InboxBeacon has been added. You're done installing.

Chrome keeps the extension up to date by itself.

## Pin the beacon icon

Chrome hides new extensions behind the puzzle icon. Pin InboxBeacon so you can open it in one click:

1. Choose the puzzle icon to the right of the address bar.
2. Find **InboxBeacon** in the list and choose the pin next to it.

The beacon icon now stays in the toolbar.

## Check it's working

Choose the beacon icon. A small window opens, called the popup. Before you connect Zoho Mail, it looks like this:

![The InboxBeacon popup before connecting, with a Connect Zoho Mail button](../../assets/docs/popup-connect.png)

The grey dot and **No provider** at the top mean InboxBeacon isn't connected to your mail yet. That's the next step.

**Next:** [Step 2: Connect Zoho Mail](/docs/connect-zoho-mail/)

## Something not right?

- **There's no Add to Chrome button.** You're probably not using Chrome, or you're on a phone. InboxBeacon needs Chrome on a computer.
- **The button says Remove from Chrome.** InboxBeacon is already installed. Pin it and carry on.
- **Your work computer blocks extensions.** Some organizations only allow approved extensions. Ask your IT team.

## Install from the source code

Only for developers, for example to run your own build with your own tracking server. You need [Node.js](https://nodejs.org) 22 or later.

```
git clone https://github.com/MatrixLab-io/inboxbeacon
cd inboxbeacon && npm install
npm run build -w @inboxbeacon/extension
```

Then load it:

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** in the top right corner.
3. Choose **Load unpacked** and select the `apps/extension/dist` folder.
4. Pin it as described above.

> An unpacked extension doesn't update itself. To get a new version, pull and rebuild, then choose the reload icon on the extension's card in `chrome://extensions`.
