---
title: Possible automated opens
description: Mail security scanners and image proxies often request images before a person does. InboxBeacon flags these and doesn't count them.
---

## How they are spotted

The tracking server marks a request as a possible automated open when:

- it arrives within 10 seconds of the email being sent, which is usually a scanner checking the message on delivery
- its user agent is missing, or belongs to a known security scanner or scripted client

Everything else is recorded as a detected open. Repeat requests for the same email within 60 seconds count once.

## Apple Mail Privacy Protection

Apple Mail can fetch images through its own relays, with an ordinary user agent, well after delivery. These requests look like a person and are recorded as detected opens. This is one reason a detected open is a signal, not proof.

## Where they appear

Possible automated opens appear on the email's timeline so you can see what happened. They don't change the email's status and don't raise a notification.
