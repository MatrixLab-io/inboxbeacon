---
title: What open tracking can’t tell
description: Open tracking sees image requests, nothing more. Here is what that leaves out.
---

## Emails sent outside Chrome

InboxBeacon is a Chrome extension, so it works only in Zoho Mail on the web (mail.zoho.com) in Chrome on a computer. It doesn't run in the Zoho Mail desktop app, the Zoho Mail mobile apps or Chrome on a phone.

- **Sending.** Emails you send from the desktop or mobile app carry no tracking image. They're sent normally, just untracked.
- **Your own views.** InboxBeacon stops your own views from counting only in Zoho Mail in the Chrome where it's installed. Opening a sent tracked email in the desktop app, on your phone or in another browser requests the image, and that shows as a detected open.
- **Notifications and history.** InboxBeacon checks for new opens every minute while Chrome is running on that computer. When Chrome is closed, nothing is checked and no notification appears. Opens are recorded on the server and show up the next time Chrome runs.

How the recipient reads your email doesn't matter. Opens are detected in any mail app on any device, as long as it loads images.

## Whether a person read the email

An image request means a mail app or service loaded the image. Scanners, proxies and pre-fetching all do that without a person reading anything.

## Emails read with images off

Many mail apps block remote images by default. A recipient can read and reply to your email and never request the image. No detected open never means the email wasn't read.

## Who opened an email to several people

One email carries one image. See [Emails to several people](/docs/several-recipients/).

## Where or on what device

InboxBeacon doesn't record IP addresses, locations or devices, so it can't tell you any of them.

## Zoho Mail changes

Zoho Mail doesn't document its page structure. If Zoho changes it, the tracking icon may disappear from the compose window. Emails are then sent untracked rather than broken. Scheduled emails ("Send Later") aren't tracked.
