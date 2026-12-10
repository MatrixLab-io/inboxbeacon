import { describe, expect, it } from 'vitest'
import { INSTALL_GUIDE, installHref } from './site'

describe('installHref', () => {
  it('opens the install guide while there is no store listing', () => {
    expect(installHref(undefined)).toBe(INSTALL_GUIDE)
    expect(installHref('')).toBe(INSTALL_GUIDE)
    expect(installHref('   ')).toBe(INSTALL_GUIDE)
  })

  it('uses a Chrome Web Store listing when one is set', () => {
    const url = 'https://chromewebstore.google.com/detail/inboxbeacon/abc'
    expect(installHref(url)).toBe(url)
  })

  it('ignores anything that is not a Chrome Web Store link', () => {
    expect(installHref('https://example.com/inboxbeacon')).toBe(INSTALL_GUIDE)
    expect(installHref('javascript:alert(1)')).toBe(INSTALL_GUIDE)
  })
})
