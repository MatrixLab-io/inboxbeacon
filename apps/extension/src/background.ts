import { SELF_OPEN_RULE_ID, selfOpenRule } from './self-opens'
import { DEFAULT_STATE, defaultArea, loadState, savePreferences } from './storage'
import { isZohoMailUrl, PROVIDER_SEEN } from './zoho'

// Writes defaults on install so every page reads a complete state. Nothing is
// sent anywhere here: the tracking server is first contacted when an email is tracked.
chrome.runtime.onInstalled.addListener(async () => {
  const area = defaultArea()
  const state = await loadState(area)
  await area.set({ ...DEFAULT_STATE, ...state })
  await blockSelfOpens(state.serverUrl)
})

/** Replaces the rule that keeps the user's own Zoho Mail views from being recorded as opens. */
async function blockSelfOpens(serverUrl: string) {
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: [SELF_OPEN_RULE_ID], addRules: [selfOpenRule(serverUrl)] })
}

// Dynamic rules survive restarts; this re-applies the rule in case it was lost.
chrome.runtime.onStartup.addListener(async () => blockSelfOpens((await loadState(defaultArea())).serverUrl))

// Follow the tracking server address when it changes.
chrome.storage.onChanged.addListener((changes, areaName) => {
  const next: unknown = changes.serverUrl?.newValue
  if (areaName === 'local' && typeof next === 'string') void blockSelfOpens(next)
})

// The Zoho Mail content script reports a signed-in mailbox. Trust it only when
// it comes from this extension, running in a Zoho Mail tab.
chrome.runtime.onMessage.addListener((message: unknown, sender) => {
  if ((message as { type?: unknown } | null)?.type !== PROVIDER_SEEN) return
  if (sender.id !== chrome.runtime.id || !isZohoMailUrl(sender.tab?.url)) return
  void savePreferences(defaultArea(), { providerConnected: true })
})
