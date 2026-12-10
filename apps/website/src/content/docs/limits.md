---
title: What open tracking can’t tell
description: Open tracking sees image requests, nothing more. Here is what that leaves out.
---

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
