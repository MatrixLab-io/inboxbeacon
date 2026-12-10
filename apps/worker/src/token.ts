/** Tokens are random, URL-safe and carry no information about the email. */
const TOKEN = /^[A-Za-z0-9_-]{22,64}$/

export const isToken = (value: string): boolean => TOKEN.test(value)

/** SHA-256 as lowercase hex. Tokens and credentials are stored only in this form. */
export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export const hashToken = sha256Hex

const HASH = /^[0-9a-f]{64}$/
export const isHash = (value: unknown): value is string => typeof value === 'string' && HASH.test(value)

/** A random URL-safe string with the given number of random bytes. */
export function randomId(bytes: number): string {
  const raw = crypto.getRandomValues(new Uint8Array(bytes))
  return btoa(String.fromCharCode(...raw))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}
