---
title: Introduction
description: InboxBeacon is a free, open-source Chrome extension that shows when the tracking image in an email you sent from Zoho Mail is requested.
---

## What it does

When you send an email from Zoho Mail with tracking on, InboxBeacon adds a small, invisible image to the end of the message. When a mail app loads that image, the tracking server records the time. The extension picks that up and shows it as a **detected open** on the email's timeline, and can notify you.

## What it doesn't do

A requested image is a signal, not proof that a person read your email. Security scanners and privacy proxies request images too, and many people read email with images turned off. InboxBeacon never labels an email "Read". [Tracking statuses](/docs/tracking-statuses/) explains each label.

It is not a CRM, an email marketing tool or a bulk sender. It tracks emails you send yourself, one at a time.

## Where your data lives

Subjects, recipients and your history stay in your browser. The tracking server stores a hash of each email's token and the time each image request arrived. The [privacy policy](/privacy/) lists everything.

## Supported mail

Zoho Mail in Chrome, today. Gmail and Outlook are coming soon and will be announced in the changelog when they work.
