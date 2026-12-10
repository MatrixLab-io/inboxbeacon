---
title: Tracking statuses
description: Every tracked email has one of four statuses. None of them is "Read", because an image request can't prove that.
---

## Detected open

The tracking image in the email was requested by something that looked like a mail app, after the email was sent. It's the strongest signal InboxBeacon has, and it still doesn't prove that a person read the email.

## Possible automated open

The image was requested, but the request looked automated: it came within seconds of sending, or from a known security scanner or scripted client. These are shown on the timeline and never counted as opens. [Possible automated opens](/docs/automated-opens/) explains how they are spotted.

## No detected open

Nothing has requested the image yet. The recipient may not have opened the email, or may have read it with images turned off.

## Tracking unavailable

The email couldn't carry a tracking image, for example because it was sent as plain text.
