import type { Notice, TrackedEmail } from '@inboxbeacon/ui'
import { DEFAULT_STATE, memoryArea, type Area } from '../storage'

const MIN = 60_000
const HOUR = 60 * MIN

/** Sample data for previewing the popup during development. Never part of the built extension. */
export function demoArea(now: number): Area {
  const from = { name: 'Sam Carter', email: 'sam@carter-studio.example' }
  const email = (id: string, subject: string, name: string, sentAgo: number, opens: number[]): TrackedEmail => ({
    id,
    subject,
    from,
    recipients: [{ id: `${id}-r`, name, email: `${name.split(' ')[0].toLowerCase()}@example.com`, role: 'to' }],
    sentAt: now - sentAgo,
    sendMode: 'individual',
    events: opens.map((ago, i) => ({ id: `${id}-e${i}`, at: now - ago, kind: 'detected' as const, recipientId: `${id}-r` })),
    revoked: false,
    tokenId: `ibt_${id}`,
  })
  const emails = [
    email('a', 'Invoice #1042 for the March retainer', 'Priya Nair', 7 * HOUR, [6 * HOUR, 23 * MIN]),
    email('b', 'Following up on the API proposal', 'Tomás Herrera', 5 * HOUR, [2 * HOUR]),
    email('c', 'Notes from Thursday and next steps', 'Jonas Weber', 6 * HOUR, []),
  ]
  const notice = (id: string, emailId: string, ago: number, kind: Notice['kind'], recipientName: string, read: boolean): Notice => ({
    id,
    emailId,
    at: now - ago,
    kind,
    recipientName,
    read,
  })
  const notices = [
    notice('n1', 'a', 23 * MIN, 'detected', 'Priya Nair', false),
    notice('n2', 'b', 2 * HOUR, 'detected', 'Tomás Herrera', false),
    notice('n3', 'c', 5 * HOUR, 'automated', 'Jonas Weber', false),
    notice('n4', 'a', 6 * HOUR, 'detected', 'Priya Nair', true),
  ]
  return memoryArea({ ...DEFAULT_STATE, preferences: { ...DEFAULT_STATE.preferences, providerConnected: true }, emails, notices })
}
