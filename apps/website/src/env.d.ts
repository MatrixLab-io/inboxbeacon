interface ImportMetaEnv {
  /** Chrome Web Store listing for "Add to Chrome". Unset until the listing exists. */
  readonly PUBLIC_CHROME_STORE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
