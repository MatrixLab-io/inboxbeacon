import { DEFAULT_STATE, defaultArea, loadState, savePreferences } from './storage'
import { isZohoMailUrl, PROVIDER_SEEN } from './zoho'

// Writes defaults on install so every page reads a complete state. Nothing is
// sent anywhere here: the tracking server is first contacted when an email is tracked.
chrome.runtime.onInstalled.addListener(async () => {
  const area = defaultArea()
  const state = await loadState(area)
  await area.set({ ...DEFAULT_STATE, ...state })
})

// The Zoho Mail content script reports a signed-in mailbox. Trust it only when
// it comes from this extension, running in a Zoho Mail tab.
chrome.runtime.onMessage.addListener((message: unknown, sender) => {
  if ((message as { type?: unknown } | null)?.type !== PROVIDER_SEEN) return
  if (sender.id !== chrome.runtime.id || !isZohoMailUrl(sender.tab?.url)) return
  void savePreferences(defaultArea(), { providerConnected: true })
})
