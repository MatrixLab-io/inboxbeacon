---
title: 'Step 4: Check for opens'
description: See which of your emails were opened, in the popup, in a notification, or in the dashboard with a full timeline.
---

## In the popup

1. Choose the beacon icon in the Chrome toolbar.
2. Under **Today**, see how many emails you tracked and how many detected opens there were.
3. **Recent activity** lists the latest opens, newest first, with the recipient and subject.

InboxBeacon checks for new opens once a minute while Chrome is running, and straight away when you open the popup.

## In a notification

The first time an email is opened, a notification appears in the corner of your screen. Make sure they get through:

1. Choose the beacon icon.
2. Choose **Send a test notification**. It's in the **Get notified when an email is opened** box the first time you open the popup, and on the **Preferences** tab after that.
3. If a notification saying "InboxBeacon test" appears, choose **Yes, I saw it**. If not, choose **No, nothing appeared** and follow the steps shown. [Notifications](/docs/notifications/) has more help.

## In the dashboard

1. Choose the beacon icon, then **Open dashboard**. It opens in a new tab.
2. Choose **Tracking history** on the left. Every tracked email is listed with its status and how many detected opens it has.

   ![Tracking history: a list of sent emails, each with a status such as Detected open, No detected open, Possible automated open or Tracking unavailable](../../assets/docs/history.png)

3. Choose an email to see its details and a timeline of everything that happened, newest first.

   ![Email details: when the email was first and last opened, how many detected opens it had, and a timeline with each open](../../assets/docs/email-details.png)

[Dashboard and history](/docs/dashboard-and-history/) shows how to search, filter and export.

## Reading the status

Every email has one of four statuses:

| Status                      | What it means                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------ |
| **Detected open**           | A mail app loaded the image. A strong sign your email was opened, but not proof someone read it. |
| **Possible automated open** | Something loaded the image, but it looked like a security scanner, not a person. Not counted.    |
| **No detected open**        | Nothing has loaded the image yet. The email may be unread, or read with images turned off.       |
| **Tracking unavailable**    | The email couldn't carry the image, for example because it was sent as plain text.               |

No status means "Read", because an image can't prove that. [Tracking statuses](/docs/tracking-statuses/) explains each one in more detail.

## You're set up

From now on, every email you send from Zoho Mail in Chrome is tracked unless you turn it off. Next, learn what each status can and can't tell you in [Tracking statuses](/docs/tracking-statuses/).
