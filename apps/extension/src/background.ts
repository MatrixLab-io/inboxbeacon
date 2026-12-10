import { createClient } from './api'
import { EMAIL_SENT, PROVIDER_SEEN } from './messages'
import { SELF_OPEN_RULE_ID, selfOpenRule } from './self-opens'
import { DEFAULT_STATE, defaultArea, loadState, savePreferences } from './storage'
import { isEmailSent, recordSentEmail } from './tracking'
import { isZohoMailUrl } from './zoho'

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

// Emails are recorded one at a time, so two sends close together cannot both
// create an installation or overwrite each other's history entry.
let queue: Promise<unknown> = Promise.resolve()

// Messages from the Zoho Mail content script. Trusted only when they come from
// this extension, running in a Zoho Mail tab.
chrome.runtime.onMessage.addListener((message: unknown, sender) => {
  if (sender.id !== chrome.runtime.id || !isZohoMailUrl(sender.tab?.url)) return
  const type = (message as { type?: unknown } | null)?.type
  if (type === PROVIDER_SEEN) {
    void savePreferences(defaultArea(), { providerConnected: true })
  } else if (type === EMAIL_SENT && isEmailSent(message)) {
    queue = queue.then(() => recordSentEmail(defaultArea(), createClient, message)).catch(() => {})
  }
})
