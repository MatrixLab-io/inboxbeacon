import { describe, expect, it } from 'vitest'
import {
  CHROME_STORE_URL,
  coffeeHref,
  INSTALL_GUIDE,
  INSTALL_LINK,
  INSTALL_URL,
  installHref,
  installLinkAttrs,
  softwareSchema,
} from './site'

describe('installHref', () => {
  it('sends "Add to Chrome" to the published listing', () => {
    expect(installHref(CHROME_STORE_URL)).toBe(CHROME_STORE_URL)
    expect(INSTALL_URL).toBe(CHROME_STORE_URL)
  })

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

describe('installLinkAttrs', () => {
  it('opens the Chrome Web Store in a new tab', () => {
    expect(installLinkAttrs(CHROME_STORE_URL)).toEqual({ target: '_blank', rel: 'noopener' })
    expect(INSTALL_LINK).toEqual({ target: '_blank', rel: 'noopener' })
  })

  it('keeps the install guide in the same tab', () => {
    expect(installLinkAttrs(INSTALL_GUIDE)).toEqual({})
  })
})

describe('coffeeHref', () => {
  it('hides the coffee link until one is set', () => {
    expect(coffeeHref(undefined)).toBeNull()
    expect(coffeeHref('  ')).toBeNull()
  })

  it('accepts a Buy Me a Coffee page', () => {
    expect(coffeeHref('https://buymeacoffee.com/someone')).toBe('https://buymeacoffee.com/someone')
    expect(coffeeHref('https://www.buymeacoffee.com/some.one/')).toBe('https://www.buymeacoffee.com/some.one/')
  })

  it('rejects other addresses', () => {
    expect(coffeeHref('http://buymeacoffee.com/someone')).toBeNull()
    expect(coffeeHref('https://buymeacoffee.com/')).toBeNull()
    expect(coffeeHref('https://buymeacoffee.com.evil.example/someone')).toBeNull()
    expect(coffeeHref('https://example.com/coffee')).toBeNull()
  })
})

describe('softwareSchema', () => {
  it('describes a free Chrome extension with its store listing, and no ratings', () => {
    const schema = softwareSchema('https://inboxbeacon.app', 'About it')
    expect(schema).toMatchObject({
      '@type': 'SoftwareApplication',
      url: 'https://inboxbeacon.app/',
      image: 'https://inboxbeacon.app/og-image.png',
      operatingSystem: 'Chrome',
      offers: { price: '0' },
      downloadUrl: CHROME_STORE_URL,
    })
    expect(schema).not.toHaveProperty('aggregateRating')
    expect(schema).not.toHaveProperty('review')
  })

  it('leaves out the download link when it is not a store listing', () => {
    expect(softwareSchema('https://inboxbeacon.app', 'About it', INSTALL_GUIDE)).not.toHaveProperty('downloadUrl')
  })
})
