import type { TrackedEmail } from '@inboxbeacon/ui'
import { sha256Hex, type Client, type ExpiryDays, type Installation } from './api'
import type { EmailSentMessage } from './messages'
import { loadState, type Area } from './storage'

export const EXPIRY_DAYS: ExpiryDays = 90
const SERVER_UNREACHABLE = 'The tracking server could not be reached when this email was sent.'

/** Type guard for a message crossing from the content script, which is not trusted to be well formed. */
export function isEmailSent(value: unknown): value is EmailSentMessage {
  const m = value as Partial<EmailSentMessage> | null
  const person = (p: unknown) =>
    typeof (p as { email?: unknown } | null)?.email === 'string' && typeof (p as { name?: unknown }).name === 'string'
  return (
    !!m &&
    (m.token === null || (typeof m.token === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(m.token))) &&
    typeof m.sentAt === 'number' &&
    typeof m.subject === 'string' &&
    person(m.from) &&
    Array.isArray(m.recipients) &&
    m.recipients.every((r) => person(r) && ['to', 'cc', 'bcc'].includes(r.role))
  )
}

/**
 * Registers the email's token with the tracking server and saves the email to
 * local history. Only the token hash leaves the browser. A failure to register
 * is recorded on the email, never hidden.
 */
export async function recordSentEmail(
  area: Area,
  clientFor: (serverUrl: string) => Client,
  message: EmailSentMessage,
): Promise<TrackedEmail> {
  const state = await loadState(area)
  let tokenId = ''
  let unavailableReason = message.token === null ? (message.unavailableReason ?? 'No tracking image was added.') : undefined

  if (message.token !== null) {
    tokenId = await sha256Hex(message.token)
    try {
      const client = clientFor(state.serverUrl)
      let installation: Installation | null = state.installation
      if (!installation) {
        installation = await client.createInstallation()
        await area.set({ installation })
      }
      await client.registerTokens(installation.credential, [message.token], EXPIRY_DAYS)
    } catch {
      unavailableReason = SERVER_UNREACHABLE
    }
  }

  const id = crypto.randomUUID()
  const email: TrackedEmail = {
    id,
    subject: message.subject || '(no subject)',
    from: message.from,
    recipients: message.recipients.map((r, i) => ({ ...r, id: `${id}-r${i}` })),
    sentAt: message.sentAt,
    // One image per message: an open can be attributed only when there is a single recipient.
    sendMode: message.recipients.length === 1 ? 'individual' : 'shared',
    events: [],
    ...(unavailableReason && { unavailableReason }),
    revoked: false,
    tokenId,
  }
  // Re-read so an email saved while the server was being contacted is not lost.
  await area.set({ emails: [email, ...(await loadState(area)).emails] })
  return email
}
