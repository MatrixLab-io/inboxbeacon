// Links and settings shared by every page.

export const GITHUB_URL = 'https://github.com/MatrixLab-io/inboxbeacon'
export const CHANGELOG_URL = `${GITHUB_URL}/blob/main/CHANGELOG.md`
export const LICENSE_URL = `${GITHUB_URL}/blob/main/LICENSE`
export const SECURITY_URL = `${GITHUB_URL}/security/policy`
export const ISSUES_URL = `${GITHUB_URL}/issues`
export const NEW_ISSUE_URL = `${GITHUB_URL}/issues/new/choose`
export const DOCS_SOURCE_URL = `${GITHUB_URL}/tree/main/apps/website/src/content/docs`
export const SUPPORT_EMAIL = 'support@inboxbeacon.app'
export const INSTALL_GUIDE = '/docs/install/'

/** The image shown when a page is shared on Facebook, X, LinkedIn and others (public/og-image.png). */
export const SHARE_IMAGE = {
  path: '/og-image.png',
  width: 1200,
  height: 630,
  alt: 'InboxBeacon: know what happens after you hit send. Email open tracking for Zoho Mail, honestly labelled. Free and open source.',
}

/** The extension's Chrome Web Store listing. */
export const CHROME_STORE_URL = 'https://chromewebstore.google.com/detail/inboxbeacon/kogfenjomjgdpgnbbgcfbbgmajbendni'

/** Where "Add to Chrome" goes: a Chrome Web Store listing, or the install guide for anything else. */
export function installHref(storeUrl: string | undefined): string {
  const url = storeUrl?.trim()
  return url && /^https:\/\/chromewebstore\.google\.com\//.test(url) ? url : INSTALL_GUIDE
}

/** PUBLIC_CHROME_STORE_URL overrides the listing, for a fork that publishes its own. */
export const INSTALL_URL = installHref(import.meta.env.PUBLIC_CHROME_STORE_URL || CHROME_STORE_URL)

/**
 * Link attributes for "Add to Chrome": the store opens in a new tab so the website stays open;
 * the install guide fallback is on this site and opens in the same tab. `noopener` without
 * `noreferrer`, so the store still sees visits coming from the website.
 */
export function installLinkAttrs(href: string): { target?: '_blank'; rel?: string } {
  return /^https:\/\//.test(href) ? { target: '_blank', rel: 'noopener' } : {}
}

export const INSTALL_LINK = installLinkAttrs(INSTALL_URL)

/**
 * The maintainer's Buy Me a Coffee page, from PUBLIC_BUY_ME_A_COFFEE_URL at build time.
 * Null when unset or not a buymeacoffee.com page: the coffee card and footer link are then not shown.
 */
export function coffeeHref(url: string | undefined): string | null {
  const value = url?.trim()
  return value && /^https:\/\/(www\.)?buymeacoffee\.com\/[A-Za-z0-9_.-]+\/?$/.test(value) ? value : null
}

export const COFFEE_URL = coffeeHref(import.meta.env.PUBLIC_BUY_ME_A_COFFEE_URL)

/**
 * Structured data for search engines (schema.org SoftwareApplication), placed on the home page.
 * Only facts: no ratings or reviews, and the download link only when it is a Chrome Web Store listing.
 */
export function softwareSchema(site: URL | string, description: string, storeUrl: string = INSTALL_URL) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'InboxBeacon',
    description,
    url: new URL('/', site).href,
    image: new URL(SHARE_IMAGE.path, site).href,
    applicationCategory: 'BrowserApplication',
    operatingSystem: 'Chrome',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    ...(storeUrl.startsWith('https://chromewebstore.google.com/') ? { downloadUrl: storeUrl, installUrl: storeUrl } : {}),
    license: LICENSE_URL,
    sameAs: [GITHUB_URL],
    publisher: { '@type': 'Organization', name: 'MatrixLab', url: 'https://github.com/MatrixLab-io' },
  }
}
