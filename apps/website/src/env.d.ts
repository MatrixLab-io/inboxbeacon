interface ImportMetaEnv {
  /** Overrides the Chrome Web Store listing for "Add to Chrome" (a fork with its own listing). */
  readonly PUBLIC_CHROME_STORE_URL?: string
  /** The maintainer's Buy Me a Coffee page. Unset hides the coffee card and footer link. */
  readonly PUBLIC_BUY_ME_A_COFFEE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
