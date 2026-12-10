export type TrackingStatus = 'detected' | 'automated' | 'none' | 'unavailable'
export type EventKind = 'detected' | 'automated'

export interface Person {
  name: string
  email: string
}

export interface Recipient extends Person {
  id: string
  role: 'to' | 'cc' | 'bcc'
}

export interface TrackEvent {
  id: string
  at: number
  kind: EventKind
  /** null when the email was sent as one shared copy, so the open can't be attributed. */
  recipientId: string | null
  /** Why an event was classed as possibly automated. */
  reason?: string
}

export interface TrackedEmail {
  id: string
  subject: string
  from: Person
  recipients: Recipient[]
  sentAt: number
  /** individual = one personalised copy per recipient; shared = one copy for everyone. */
  sendMode: 'individual' | 'shared'
  events: TrackEvent[]
  unavailableReason?: string
  revoked: boolean
  tokenId: string
}

export interface Notice {
  id: string
  emailId: string
  at: number
  kind: EventKind
  recipientName: string | null
  read: boolean
}

export type Scenario = 'normal' | 'empty' | 'loading' | 'error' | 'no-provider'
export type ThemePref = 'light' | 'dark' | 'system'

export interface Settings {
  providerConnected: boolean
  trackByDefault: boolean
  individualSend: 'ask' | 'never'
  flagAutomated: boolean
  dedupeWindow: '30s' | '1m' | '5m'
  tokenExpiry: '30' | '90' | '180'
  autoDelete: 'never' | '90' | '365'
  notifyFirstOpen: boolean
  notifyEveryOpen: boolean
  notifyAutomated: boolean
  quietHours: boolean
  browserPermission: 'default' | 'granted' | 'denied'
}
