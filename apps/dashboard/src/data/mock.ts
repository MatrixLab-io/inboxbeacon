/**
 * DEMO DATA ONLY.
 * Everything in this file is generated for the UI prototype. None of it comes
 * from real tracking, and the names and addresses are fictional (.example).
 */
import { HOUR, MIN } from '@inboxbeacon/ui'
import type { Notice, Person, Recipient, Settings, TrackedEmail, TrackEvent } from '@inboxbeacon/ui'

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const DEMO_SENDER: Person = { name: 'Sam Carter', email: 'sam@carter-studio.example' }

const PEOPLE: Person[] = [
  { name: 'Priya Nair', email: 'priya.nair@northwind.example' },
  { name: 'Tomás Herrera', email: 'tomas@herrera-build.example' },
  { name: 'Mei Tanaka', email: 'mei.tanaka@kumo-labs.example' },
  { name: 'Jonas Weber', email: 'j.weber@altstadt.example' },
  { name: 'Amara Okoye', email: 'amara@okoye-partners.example' },
  { name: 'Leila Haddad', email: 'leila.haddad@cedarline.example' },
  { name: 'Daniel Brooks', email: 'dbrooks@fieldnote.example' },
  { name: 'Sofia Lindqvist', email: 'sofia@lindqvist.example' },
  { name: 'Rahul Menon', email: 'rahul.menon@tidepool.example' },
  { name: 'Grace Whitfield', email: 'grace@whitfield-law.example' },
  { name: 'Mateo Rossi', email: 'mateo.rossi@portico.example' },
  { name: 'Hannah Kim', email: 'hannah.kim@brightside.example' },
  { name: 'Owen Gallagher', email: 'owen@gallagher-co.example' },
  { name: 'Nadia Petrova', email: 'nadia.petrova@harbor.example' },
]

const SUBJECTS = [
  'Invoice #1042 for the March retainer',
  'Following up on the API proposal',
  'Revised quote for the checkout redesign',
  'Notes from Thursday and next steps',
  'Contract draft v3 for your review',
  'Staging link for the new onboarding flow',
  'Are we still on for Tuesday?',
  'Application for the Senior Engineer role',
  'Access request for the analytics workspace',
  'Second reminder: invoice #1038 is overdue',
  'Proposal: migrating the billing service',
  'Reference check for Dana Whitlow',
  'Updated timeline for the mobile release',
  'Intro: Sam Carter and the Kumo Labs team',
  'Signed NDA attached',
  'Question about the webhook retry policy',
  'Thanks for the call today',
  'Design review feedback, round two',
  'Renewal terms for next year',
  'Bug report: export fails over 10k rows',
  'Portfolio and case studies',
  'Estimate for the data import tool',
  'Checking in on the security questionnaire',
  'Workshop agenda for the 14th',
  'Change request: add SSO to phase one',
  'Handover document for the support team',
  'Availability next week',
  'Deposit received, kicking off Monday',
  'Draft press note for the launch',
  'Final files and source archive',
  'Feedback on the pricing page copy',
  'Invoice #1035 for February',
  'Scope summary after our call',
  'Request for a testimonial',
  'Budget options for Q3',
  'Welcome aboard: project kickoff details',
]

const AUTOMATED_REASONS = [
  'Requested by Apple Mail Privacy Protection, which loads images whether or not the email is opened.',
  'Requested by a mail security scanner seconds after delivery.',
  'Requested through an image proxy before a person could plausibly have opened it.',
]

const UNAVAILABLE_REASONS = [
  'This email was sent as plain text, which can’t carry a tracking image.',
  'Tracking was turned off when this email was sent.',
]

export interface DemoData {
  emails: TrackedEmail[]
  notices: Notice[]
}

export function buildDemo(now: number): DemoData {
  const r = rng(20261210)
  const emails: TrackedEmail[] = []

  for (let i = 0; i < SUBJECTS.length; i++) {
    const sentAt = now - (i * 17 * HOUR + r() * 9 * HOUR + 35 * MIN)
    const count = i % 6 === 5 ? (i % 12 === 11 ? 3 : 2) : 1
    const recipients: Recipient[] = Array.from({ length: count }, (_, k) => ({
      ...PEOPLE[(i * 5 + k * 3) % PEOPLE.length],
      id: `r${i}-${k}`,
      role: k === 0 ? 'to' : 'cc',
    }))
    const sendMode: TrackedEmail['sendMode'] = count > 1 && i % 12 === 11 ? 'shared' : 'individual'
    const events: TrackEvent[] = []
    let unavailableReason: string | undefined
    const attribute = () => (sendMode === 'shared' ? null : recipients[Math.floor(r() * count)].id)
    const automated = (at: number) =>
      events.push({ id: `e${i}-${events.length}`, at, kind: 'automated', recipientId: attribute(), reason: AUTOMATED_REASONS[i % 3] })

    if (i % 9 === 4) {
      unavailableReason = UNAVAILABLE_REASONS[i % 2]
    } else if (i % 5 === 2) {
      // no requests detected
    } else if (i % 7 === 3) {
      automated(sentAt + (4 + r() * 36) * 1000)
    } else {
      if (i % 4 === 1) automated(sentAt + 8000)
      let t = sentAt + (i === 0 ? 12 : 6 + r() * 240) * MIN
      const n = 1 + Math.floor(r() * 5)
      for (let k = 0; k < n && t < now - MIN; k++) {
        events.push({ id: `e${i}-${events.length}`, at: t, kind: 'detected', recipientId: attribute() })
        t += (10 + r() * 900) * MIN
      }
    }

    emails.push({
      id: `em-${1000 + SUBJECTS.length - i}`,
      subject: SUBJECTS[i],
      from: DEMO_SENDER,
      recipients,
      sentAt,
      sendMode,
      events,
      unavailableReason,
      revoked: false,
      tokenId:
        'ibt_' +
        Math.floor(r() * 0xffffffffff)
          .toString(16)
          .padStart(10, '0'),
    })
  }

  const notices: Notice[] = emails
    .flatMap((e) =>
      e.events.map((v) => ({
        id: `n-${v.id}`,
        emailId: e.id,
        at: v.at,
        kind: v.kind,
        recipientName: e.recipients.find((p) => p.id === v.recipientId)?.name ?? null,
        read: false,
      })),
    )
    .sort((a, b) => b.at - a.at)
    .slice(0, 14)
    .map((n, idx) => ({ ...n, read: idx >= 4 }))

  return { emails, notices }
}

export const DEFAULT_SETTINGS: Settings = {
  providerConnected: true,
  trackByDefault: true,
  individualSend: 'ask',
  flagAutomated: true,
  dedupeWindow: '1m',
  tokenExpiry: '90',
  autoDelete: 'never',
  notifyFirstOpen: true,
  notifyEveryOpen: false,
  notifyAutomated: false,
  quietHours: false,
  browserPermission: 'default',
}
