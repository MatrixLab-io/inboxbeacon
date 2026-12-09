import { describe, expect, it } from 'vitest'
import { detectedOpens, firstOpen, fmtRel, HOUR, lastOpen, MIN, recipientLabel, statusOf, toCsv } from './lib'
import type { TrackedEmail, TrackEvent } from './types'

const event = (at: number, kind: TrackEvent['kind']): TrackEvent => ({ id: `e${at}`, at, kind, recipientId: 'r1' })

function email(patch: Partial<TrackedEmail> = {}): TrackedEmail {
  return {
    id: 'em-1',
    subject: 'Quote, "final" version',
    from: { name: 'Sam Carter', email: 'sam@example.com' },
    recipients: [{ id: 'r1', name: 'Priya Nair', email: 'priya@example.com', role: 'to' }],
    sentAt: 1_000,
    sendMode: 'individual',
    events: [],
    revoked: false,
    tokenId: 'ibt_0000000000',
    ...patch,
  }
}

describe('statusOf', () => {
  it('reports no detected open when there are no events', () => {
    expect(statusOf(email())).toBe('none')
  })

  it('reports a detected open when any event is a detected open', () => {
    expect(statusOf(email({ events: [event(2_000, 'automated'), event(3_000, 'detected')] }))).toBe('detected')
  })

  it('never upgrades automated-only requests to a detected open', () => {
    expect(statusOf(email({ events: [event(2_000, 'automated')] }))).toBe('automated')
  })

  it('reports unavailable ahead of any events', () => {
    expect(statusOf(email({ unavailableReason: 'Plain text', events: [event(2_000, 'detected')] }))).toBe('unavailable')
  })
})

describe('open helpers', () => {
  const e = email({ events: [event(2_000, 'automated'), event(3_000, 'detected'), event(9_000, 'detected')] })

  it('counts only detected opens', () => {
    expect(detectedOpens(e)).toHaveLength(2)
  })

  it('takes first and last from detected opens only', () => {
    expect(firstOpen(e)).toBe(3_000)
    expect(lastOpen(e)).toBe(9_000)
  })

  it('returns null when nothing was detected', () => {
    expect(firstOpen(email())).toBeNull()
    expect(lastOpen(email())).toBeNull()
  })
})

describe('recipientLabel', () => {
  it('shows the first recipient and how many more', () => {
    const e = email({
      recipients: [
        { id: 'r1', name: 'Priya Nair', email: 'priya@example.com', role: 'to' },
        { id: 'r2', name: 'Jonas Weber', email: 'jonas@example.com', role: 'cc' },
      ],
    })
    expect(recipientLabel(e)).toBe('Priya Nair +1')
  })
})

describe('fmtRel', () => {
  const now = 10 * HOUR
  it('formats minutes and hours', () => {
    expect(fmtRel(now - 30_000, now)).toBe('just now')
    expect(fmtRel(now - 23 * MIN, now)).toBe('23m ago')
    expect(fmtRel(now - 5 * HOUR, now)).toBe('5h ago')
  })
})

describe('toCsv', () => {
  it('escapes quotes and writes one row per email', () => {
    const lines = toCsv([email({ events: [event(3_000, 'detected')] })]).split('\n')
    expect(lines).toHaveLength(2)
    expect(lines[1]).toContain('"Quote, ""final"" version"')
    expect(lines[1]).toContain('"Detected open"')
    expect(lines[1].endsWith('"1"')).toBe(true)
  })
})
