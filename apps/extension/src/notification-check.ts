/**
 * Whether the user has confirmed that browser notifications reach them.
 * ask: not checked yet. sent: a test was sent, waiting for an answer.
 * failed: nothing appeared, or Chrome reports notifications blocked. done: confirmed or skipped.
 */
export type NotificationCheck = 'ask' | 'sent' | 'failed' | 'done'

export const TEST_NOTIFICATION_ID = 'inboxbeacon-test'

/** The part of chrome.notifications the check uses, so tests can supply their own. */
export interface Notifier {
  getPermissionLevel(): Promise<string>
  create(id: string, options: { type: 'basic'; iconUrl: string; title: string; message: string }): Promise<unknown>
}

export const defaultNotifier = (): Notifier | null =>
  typeof chrome !== 'undefined' && chrome.notifications ? (chrome.notifications as unknown as Notifier) : null

/**
 * Shows a test notification. Resolves to the next check state: sent when Chrome
 * accepted it (whether the computer shows it is for the user to say), failed when
 * Chrome reports notifications blocked for the extension or could not show one.
 */
export async function sendTestNotification(notifier: Notifier | null): Promise<NotificationCheck> {
  if (!notifier) return 'failed'
  try {
    if ((await notifier.getPermissionLevel()) !== 'granted') return 'failed'
    await notifier.create(TEST_NOTIFICATION_ID, {
      type: 'basic',
      iconUrl: 'icons/icon-128.png',
      title: 'InboxBeacon test',
      message: 'Notifications are working. You will see one like this when an email is opened.',
    })
    return 'sent'
  } catch {
    return 'failed'
  }
}
