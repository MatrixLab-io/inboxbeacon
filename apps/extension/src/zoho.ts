/**
 * Zoho Mail's web app, one host per data centre. The same list is in
 * manifest.json as content script matches; a test keeps the two in step.
 */
export const ZOHO_MAIL_HOSTS = [
  'mail.zoho.com',
  'mail.zoho.eu',
  'mail.zoho.in',
  'mail.zoho.com.au',
  'mail.zoho.jp',
  'mail.zohocloud.ca',
  'mail.zoho.com.cn',
  'mail.zoho.ae',
  'mail.zoho.sa',
] as const

/** Where "Connect Zoho Mail" sends the user. */
export const ZOHO_MAIL_URL = 'https://mail.zoho.com/zm/'

/** Sent by the content script once a signed-in mailbox has loaded. */
export const PROVIDER_SEEN = 'inboxbeacon:provider-seen'

/** True only for the Zoho Mail web app over https. */
export function isZohoMailUrl(value: string | undefined): boolean {
  if (!value) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && (ZOHO_MAIL_HOSTS as readonly string[]).includes(url.hostname) && url.pathname.startsWith('/zm/')
  } catch {
    return false
  }
}
