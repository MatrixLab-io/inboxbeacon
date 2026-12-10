import { describe, expect, it } from 'vitest'
import {
  DAY,
  detectedOpens,
  firstOpen,
  fmtBytes,
  fmtDuration,
  fmtElapsed,
  historyBytes,
  fmtRel,
  HOUR,
  lastOpen,
  MIN,
  noticeTitle,
  recipientActivity,
  recipientLabel,
  statusOf,
  timeline,
  toCsv,
  tokenExpiresAt,
} from './lib'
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

describe('fmtElapsed', () => {
  it('uses at most two units', () => {
    expect(fmtElapsed(8_000)).toBe('8 seconds')
    expect(fmtElapsed(38 * MIN + 20_000)).toBe('38 minutes')
    expect(fmtElapsed(5 * HOUR + 16 * MIN)).toBe('5 hours 16 minutes')
    expect(fmtElapsed(HOUR)).toBe('1 hour')
    expect(fmtElapsed(DAY + 7 * HOUR + 5 * MIN)).toBe('1 day 7 hours')
  })
})

describe('fmtDuration', () => {
  it('uses the largest whole unit', () => {
    expect(fmtDuration(20_000)).toBe('less than a minute')
    expect(fmtDuration(MIN)).toBe('1 minute')
    expect(fmtDuration(39 * MIN)).toBe('39 minutes')
    expect(fmtDuration(2 * HOUR + 5 * MIN)).toBe('2 hours')
    expect(fmtDuration(3 * DAY)).toBe('3 days')
  })
})

describe('tokenExpiresAt', () => {
  it('adds the expiry period to the send time', () => {
    expect(tokenExpiresAt(email(), 90)).toBe(1_000 + 90 * DAY)
  })
})

const two: TrackedEmail['recipients'] = [
  { id: 'r1', name: 'Priya Nair', email: 'priya@example.com', role: 'to' },
  { id: 'r2', name: 'Jonas Weber', email: 'jonas@example.com', role: 'cc' },
]
const at = (t: number, kind: TrackEvent['kind'], recipientId: string | null, reason?: string): TrackEvent => ({
  id: `e${t}`,
  at: t,
  kind,
  recipientId,
  reason,
})

describe('recipientActivity', () => {
  it('counts detected opens per recipient and ignores automated requests', () => {
    const e = email({ recipients: two, events: [at(2_000, 'automated', 'r2'), at(3_000, 'detected', 'r1'), at(4_000, 'detected', 'r1')] })
    expect(recipientActivity(e).map((a) => [a.opens, a.last])).toEqual([
      [2, 4_000],
      [0, null],
    ])
  })

  it('does not attribute opens when one copy was shared', () => {
    const e = email({ recipients: two, sendMode: 'shared', events: [at(3_000, 'detected', null)] })
    expect(recipientActivity(e).every((a) => a.opens === null && a.last === null)).toBe(true)
  })
})

describe('timeline', () => {
  it('starts with the send and keeps events in order', () => {
    const e = email({
      recipients: two,
      events: [
        at(2_000, 'automated', 'r2', 'Mail security scanner'),
        at(3_000, 'detected', 'r1'),
        at(4_000, 'detected', 'r2'),
        at(5_000, 'detected', 'r1'),
      ],
    })
    const t = timeline(e)
    expect(t.map((x) => x.kind)).toEqual(['sent', 'automated', 'detected', 'detected', 'detected'])
    expect(t[0].text).toBe('Sent from Zoho Mail as a separate copy for each of 2 recipients, each with its own tracking image.')
    expect(t[0].counted).toBe('Not an open')
    expect(t[1].title).toBe('Possible automated open, Jonas Weber’s copy')
    expect(t[1].text).toBe('Mail security scanner. Not counted as a detected open.')
    expect(t[1].recipient?.id).toBe('r2')
    expect(t[1].counted).toBe('Not counted as a detected open')
    expect(t[2].text).toBe('First detected open. The tracking image in Priya Nair’s copy was requested.')
    expect(t[3].text).toBe('First detected open of this recipient’s copy. The tracking image in Jonas Weber’s copy was requested.')
    expect(t[4].text).toBe('Most recent detected open. The tracking image in Priya Nair’s copy was requested again.')
  })

  it('counts each detected open per recipient', () => {
    const e = email({ recipients: two, events: [at(3_000, 'detected', 'r1'), at(4_000, 'detected', 'r2'), at(5_000, 'detected', 'r1')] })
    expect(timeline(e).map((x) => x.counted)).toEqual([
      'Not an open',
      'Detected open, 1 of 2 for Priya Nair',
      'Detected open, 1 of 1 for Jonas Weber',
      'Detected open, 2 of 2 for Priya Nair',
    ])
  })

  it('names no recipient for a shared copy', () => {
    const t = timeline(email({ recipients: two, sendMode: 'shared', events: [at(3_000, 'detected', null)] }))
    expect(t[0].text).toBe('Sent from Zoho Mail as one copy shared by 2 recipients.')
    expect(t[1].title).toBe('Detected open')
    expect(t[1].recipient).toBeNull()
    expect(t[1].counted).toBe('Detected open, 1 of 1')
    expect(t[1].text).toBe('First detected open. The tracking image was requested.')
  })
})

describe('storage usage', () => {
  it('formats sizes in the nearest sensible unit', () => {
    expect(fmtBytes(512)).toBe('512 B')
    expect(fmtBytes(84 * 1024)).toBe('84 KB')
    expect(fmtBytes(2.5 * 1024 * 1024)).toBe('2.5 MB')
    expect(fmtBytes(10 * 1024 * 1024)).toBe('10 MB')
  })

  it('measures history as stored and grows with it', () => {
    expect(historyBytes([])).toBe(2)
    expect(historyBytes([email(), email()])).toBeGreaterThan(historyBytes([email()]))
  })
})

describe('noticeTitle', () => {
  it('names the recipient when the open can be attributed', () => {
    expect(noticeTitle({ kind: 'detected', recipientName: 'Priya Nair' })).toBe('Detected open, Priya Nair')
    expect(noticeTitle({ kind: 'automated', recipientName: 'Jonas Weber' })).toBe('Possible automated open, Jonas Weber')
  })

  it('says so when the open cannot be attributed', () => {
    expect(noticeTitle({ kind: 'detected', recipientName: null })).toBe('Detected open, recipient not attributable')
  })
})
