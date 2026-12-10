/** Returns the configured support URL, or null when unset or not https. */
export function supportUrl(): string | null {
  const raw = import.meta.env.VITE_BUY_ME_A_COFFEE_URL?.trim()
  return raw && raw.startsWith('https://') ? raw : null
}
