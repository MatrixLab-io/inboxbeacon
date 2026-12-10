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

/**
 * Where "Add to Chrome" goes. The Chrome Web Store listing does not exist yet, so the
 * button opens the install guide. Set PUBLIC_CHROME_STORE_URL at build time once it does.
 */
export function installHref(storeUrl: string | undefined): string {
  const url = storeUrl?.trim()
  return url && /^https:\/\/chromewebstore\.google\.com\//.test(url) ? url : INSTALL_GUIDE
}

export const INSTALL_URL = installHref(import.meta.env.PUBLIC_CHROME_STORE_URL)

/**
 * The maintainer's Buy Me a Coffee page, from PUBLIC_BUY_ME_A_COFFEE_URL at build time.
 * Null when unset or not a buymeacoffee.com page: the coffee card and footer link are then not shown.
 */
export function coffeeHref(url: string | undefined): string | null {
  const value = url?.trim()
  return value && /^https:\/\/(www\.)?buymeacoffee\.com\/[A-Za-z0-9_.-]+\/?$/.test(value) ? value : null
}

export const COFFEE_URL = coffeeHref(import.meta.env.PUBLIC_BUY_ME_A_COFFEE_URL)
