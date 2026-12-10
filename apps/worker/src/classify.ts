export type EventKind = 'detected' | 'automated'

/** Why a request was classed as a possible automated open. */
export type AutomatedReason = 'automated_user_agent' | 'soon_after_send'

export interface Classification {
  kind: EventKind
  reason: AutomatedReason | null
}

/**
 * User agents of mail security scanners, link checkers and scripted clients.
 * Deliberately short: a wrong match hides a real open. Mail image proxies
 * that fetch when a person opens the email (Gmail, Yahoo) are not listed.
 */
const AUTOMATED_AGENTS = [
  /barracuda/i,
  /mimecast/i,
  /proofpoint/i,
  /symantec/i,
  /forcepoint/i,
  /\b(bot|crawler|spider|scanner)\b/i,
  /headlesschrome/i,
  /^(curl|wget|python-requests|python-urllib|go-http-client|java|okhttp)\b/i,
]

/**
 * Classifies one tracking image request. The user agent is read here and
 * never stored.
 *
 * Known limit: Apple Mail Privacy Protection pre-fetches images through
 * relays with an ordinary browser user agent. It is caught only when the
 * fetch happens soon after sending; later pre-fetches count as detected opens.
 */
export function classify(input: { userAgent: string | null; msSinceRegistered: number; soonAfterSendMs: number }): Classification {
  const agent = input.userAgent?.trim() ?? ''
  if (agent === '' || AUTOMATED_AGENTS.some((re) => re.test(agent))) return { kind: 'automated', reason: 'automated_user_agent' }
  if (input.msSinceRegistered < input.soonAfterSendMs) return { kind: 'automated', reason: 'soon_after_send' }
  return { kind: 'detected', reason: null }
}
