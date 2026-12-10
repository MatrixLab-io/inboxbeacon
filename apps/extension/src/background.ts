import { createClient } from './api'
import { EMAIL_SENT, PROVIDER_SEEN, SYNC_NOW } from './messages'
import { SELF_OPEN_RULE_ID, selfOpenRule } from './self-opens'
import { DEFAULT_STATE, defaultArea, loadState, savePreferences } from './storage'
import { notificationsFor } from './notify'
import { TEST_NOTIFICATION_ID } from './notification-check'
import { syncEvents } from './sync'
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
const SYNC_ALARM = 'inboxbeacon-sync'

/** Fetches new events, after any email still being recorded. Failures wait for the next run. */
const sync = () => {
  queue = queue
    .then(async () => {
      const area = defaultArea()
      const { created } = await syncEvents(area, createClient)
      if (created.length === 0) return
      for (const n of notificationsFor(created, (await loadState(area)).emails)) {
        await chrome.notifications.create(n.id, { type: 'basic', iconUrl: 'icons/icon-128.png', title: n.title, message: n.message })
      }
    })
    .catch(() => {})
  return queue
}

// A click marks that notice read, closes it and opens the popup where Chrome allows.
chrome.notifications.onClicked.addListener((id) => {
  void chrome.notifications.clear(id)
  if (id === TEST_NOTIFICATION_ID) return
  queue = queue
    .then(async () => {
      const area = defaultArea()
      const { notices } = await loadState(area)
      if (notices.some((n) => n.id === id && !n.read))
        await area.set({ notices: notices.map((n) => (n.id === id ? { ...n, read: true } : n)) })
    })
    .catch(() => {})
  void chrome.action.openPopup?.().catch(() => {})
})

// Every minute; Chrome keeps the alarm across restarts once created.
void chrome.alarms.get(SYNC_ALARM).then(async (alarm) => {
  if (!alarm) await chrome.alarms.create(SYNC_ALARM, { periodInMinutes: 1 })
})
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === SYNC_ALARM) void sync()
})

chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return
  // The popup, an extension page, asks for an immediate fetch.
  if ((message as { type?: unknown } | null)?.type === SYNC_NOW && !sender.tab) {
    void sync().then(() => sendResponse(true))
    return true
  }
  if (!isZohoMailUrl(sender.tab?.url)) return
  const type = (message as { type?: unknown } | null)?.type
  if (type === PROVIDER_SEEN) {
    void savePreferences(defaultArea(), { providerConnected: true })
  } else if (type === EMAIL_SENT && isEmailSent(message)) {
    queue = queue.then(() => recordSentEmail(defaultArea(), createClient, message)).catch(() => {})
  }
})
