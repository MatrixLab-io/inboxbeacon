---
title: Stop tracking and delete
description: Stop tracking an email, delete it, or remove everything, in your browser and on the tracking server.
---

## Stop tracking one email

Open the email in the dashboard and choose **Stop tracking**. Its token is revoked on the tracking server, so later image requests are ignored. Events already recorded are kept.

## Delete one email

Choose **Delete record** on the email. It is removed from your browser, and its token and every event recorded for it are deleted from the tracking server. This can't be undone.

## Delete everything

In the dashboard's **Settings**, **Delete all tracking history** does this for every email. **Revoke all tracking tokens** stops tracking every email sent so far and keeps your history.

## Tokens expire

Each tracking token expires 90 days after the email is sent. After that, requests for its image are ignored.

## Removing the extension

Removing InboxBeacon from Chrome deletes everything it kept in your browser. Tokens and events on the tracking server stay until they expire, so delete your history first if you want them gone sooner.
