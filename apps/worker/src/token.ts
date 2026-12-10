/** Tokens are random, URL-safe and carry no information about the email. */
const TOKEN = /^[A-Za-z0-9_-]{22,64}$/

export const isToken = (value: string): boolean => TOKEN.test(value)

/** SHA-256 of the token as lowercase hex. Only this hash is ever stored. */
export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
