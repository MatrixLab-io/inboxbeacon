import type { Person, Recipient } from '@inboxbeacon/ui'

/** Sent by the content script once a signed-in mailbox has loaded. */
export const PROVIDER_SEEN = 'inboxbeacon:provider-seen'

/** Sent by the content script after a message was sent from the provider's compose window. */
export const EMAIL_SENT = 'inboxbeacon:email-sent'

export interface EmailSentMessage {
  type: typeof EMAIL_SENT
  /** The token whose image was added to the message, or null when no image could be added. */
  token: string | null
  /** Why no image was added. Set exactly when token is null. */
  unavailableReason?: string
  sentAt: number
  subject: string
  from: Person
  recipients: Omit<Recipient, 'id'>[]
}

/** Sent by the popup when it opens, asking the background to fetch new events now. */
export const SYNC_NOW = 'inboxbeacon:sync-now'
