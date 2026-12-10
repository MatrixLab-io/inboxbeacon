// Runs inside Zoho Mail's web app. Kept free of imports so it builds to one
// plain script. It only checks that a signed-in mailbox has loaded, then
// tells the extension. It does not read mail, contacts or anything else.

const MAILBOX = '#zm_mainTab'
const GIVE_UP_AFTER_MS = 60_000

function report() {
  // Must match PROVIDER_SEEN in ../zoho.ts.
  void chrome.runtime.sendMessage({ type: 'inboxbeacon:provider-seen', provider: 'zoho' }).catch(() => {})
}

if (document.querySelector(MAILBOX)) {
  report()
} else {
  const observer = new MutationObserver(() => {
    if (!document.querySelector(MAILBOX)) return
    observer.disconnect()
    report()
  })
  observer.observe(document.documentElement, { childList: true, subtree: true })
  setTimeout(() => observer.disconnect(), GIVE_UP_AFTER_MS)
}
