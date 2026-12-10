import { describe, expect, it } from 'vitest'
import type { Notice, TrackedEmail } from '@inboxbeacon/ui'
import { notificationsFor, SUMMARY_ID } from './notify'

const notice = (id: string, at: number, kind: Notice['kind'] = 'detected', recipientName: string | null = 'Priya Nair'): Notice => ({
  id,
  emailId: 'a',
  at,
  kind,
  recipientName,
  read: false,
})
const emails = [{ id: 'a', subject: 'Invoice #1042' } as TrackedEmail]

describe('notificationsFor', () => {
  it('names the recipient and the email', () => {
    expect(notificationsFor([notice('n1', 1)], emails)).toEqual([
      { id: 'n1', title: 'Detected open, Priya Nair', message: 'Invoice #1042' },
    ])
  })

  it('says when the open cannot be attributed or the email is gone', () => {
    const [n] = notificationsFor([{ ...notice('n1', 1, 'detected', null), emailId: 'gone' }], emails)
    expect(n).toMatchObject({ title: 'Detected open, recipient not attributable', message: 'Email no longer in history' })
  })

  it('never notifies possible automated opens', () => {
    expect(notificationsFor([notice('n1', 1, 'automated')], emails)).toEqual([])
  })

  it('shows the newest three and sums up the rest', () => {
    const shown = notificationsFor(
      [1, 2, 3, 4, 5].map((i) => notice(`n${i}`, i)),
      emails,
    )
    expect(shown.map((n) => n.id)).toEqual(['n5', 'n4', 'n3', SUMMARY_ID])
    expect(shown[3].title).toBe('2 more detected opens')
    expect(
      notificationsFor(
        [1, 2, 3, 4].map((i) => notice(`n${i}`, i)),
        emails,
      )[3].title,
    ).toBe('1 more detected open')
  })
})
