import { describe, expect, it, vi } from 'vitest'
import { sendTestNotification, TEST_NOTIFICATION_ID, type Notifier } from './notification-check'

const notifier = (level: string, create: Notifier['create'] = async () => TEST_NOTIFICATION_ID): Notifier => ({
  getPermissionLevel: async () => level,
  create: vi.fn(create),
})

describe('sendTestNotification', () => {
  it('shows a test notification and waits for the user to confirm it', async () => {
    const n = notifier('granted')
    expect(await sendTestNotification(n)).toBe('sent')
    expect(n.create).toHaveBeenCalledWith(TEST_NOTIFICATION_ID, expect.objectContaining({ type: 'basic', title: 'InboxBeacon test' }))
  })

  it('goes straight to the help when Chrome blocks notifications for the extension', async () => {
    const n = notifier('denied')
    expect(await sendTestNotification(n)).toBe('failed')
    expect(n.create).not.toHaveBeenCalled()
  })

  it('reports a failure when the notification cannot be created', async () => {
    expect(
      await sendTestNotification(
        notifier('granted', async () => {
          throw new Error('no')
        }),
      ),
    ).toBe('failed')
  })

  it('fails outside the extension, where there are no notifications', async () => {
    expect(await sendTestNotification(null)).toBe('failed')
  })
})
