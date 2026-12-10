import { DEFAULT_STATE, defaultArea, loadState } from './storage'

// Writes defaults on install so every page reads a complete state. Nothing is
// sent anywhere here: the tracking server is first contacted when an email is tracked.
chrome.runtime.onInstalled.addListener(async () => {
  const area = defaultArea()
  const state = await loadState(area)
  await area.set({ ...DEFAULT_STATE, ...state })
})
