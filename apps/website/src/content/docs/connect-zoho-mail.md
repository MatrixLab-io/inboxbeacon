---
title: 'Step 2: Connect Zoho Mail'
description: InboxBeacon connects when your Zoho Mail inbox is open in Chrome. There's no password to enter and nothing to sign in to.
---

## Connect

1. Choose the beacon icon in the Chrome toolbar.
2. Choose **Connect Zoho Mail**. Zoho Mail opens in a new tab.
3. Sign in to Zoho Mail if you aren't already, and wait for your inbox to load.
4. Choose the beacon icon again.

The popup now shows **Zoho Mail** with a green dot at the top, and **Track new emails** is switched on:

![The InboxBeacon popup when connected: a green Zoho Mail dot, the Track new emails switch, and today's counts](../../assets/docs/popup.png)

That's it. You only do this once.

**Next:** [Step 3: Send a tracked email](/docs/first-tracked-email/)

## Something not right?

- **The popup still says No provider.** If Zoho Mail was already open before you installed InboxBeacon, reload that tab (press F5, or Cmd+R on a Mac), then open the popup again.
- **Your Zoho Mail address is different.** Regional addresses such as mail.zoho.eu, mail.zoho.in, mail.zoho.com.au and mail.zoho.jp work too. Open your inbox there and InboxBeacon connects the same way.
- **You use the Zoho Mail desktop or mobile app.** InboxBeacon only works in Zoho Mail in Chrome on a computer. See [what open tracking can't tell](/docs/limits/).

## How the connection works

InboxBeacon doesn't use a Zoho API and never asks for your Zoho password. It runs inside Zoho Mail pages in your browser, which lets it add a tracking switch to the window where you write emails. Your mail never passes through InboxBeacon.

## Other providers

Gmail and Outlook are coming soon. They aren't available yet.
