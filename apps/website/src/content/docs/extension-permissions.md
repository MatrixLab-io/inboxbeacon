---
title: Extension permissions
description: What InboxBeacon asks Chrome for, and why.
---

## Permissions

| Permission                     | Why                                                                                                        |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Storage                        | Keep your history and settings in this browser                                                             |
| Alarms                         | Check the tracking server for new requests once a minute                                                   |
| Notifications                  | Show a notification when an open is detected                                                               |
| Access to the tracking server  | Register tracking tokens and read your events                                                              |
| Access to Zoho Mail            | Notice that your mailbox is open, show the tracking control and add the tracking image when you send       |
| Blocking requests in Zoho Mail | Stop your own browser requesting your tracking images, so viewing your sent email doesn't count as an open |

## What Chrome shows

Chrome describes the Zoho Mail access as "read and change your data" on Zoho Mail's sites. The extension reads only the email you're sending in the compose window: sender, recipients and subject. They stay in your browser.

InboxBeacon asks for no access to other sites, your tabs or your browsing history.
