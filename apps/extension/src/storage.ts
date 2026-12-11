import type { Notice, TrackedEmail } from '@inboxbeacon/ui'
import { DEFAULT_SERVER_URL, HOSTED_SERVER_OLD_URL, HOSTED_SERVER_URL, type Installation } from './api'
import type { NotificationCheck } from './notification-check'

/** Preferences the extension owns. Everything here stays in this browser. */
export interface Preferences {
  /** False until a mail provider integration reports that it is active. */
  providerConnected: boolean
  trackNewEmails: boolean
  notifyFirstOpen: boolean
  notifyEveryOpen: boolean
  flagAutomated: boolean
}

export interface ExtensionState {
  preferences: Preferences
  emails: TrackedEmail[]
  notices: Notice[]
  serverUrl: string
  /** Created the first time an email is tracked, not before. */
  installation: Installation | null
  /** The last tracking server event already fetched. */
  eventsCursor: number
  /** Progress of the popup's check that notifications reach the user. */
  notificationCheck: NotificationCheck
}

export const DEFAULT_STATE: ExtensionState = {
  preferences: { providerConnected: false, trackNewEmails: true, notifyFirstOpen: true, notifyEveryOpen: false, flagAutomated: true },
  emails: [],
  notices: [],
  serverUrl: DEFAULT_SERVER_URL,
  installation: null,
  eventsCursor: 0,
  notificationCheck: 'ask',
}

/** The part of chrome.storage.local this module uses, so tests can supply their own. */
export interface Area {
  get(keys: string[]): Promise<Record<string, unknown>>
  set(items: Record<string, unknown>): Promise<void>
}

export function memoryArea(initial: Record<string, unknown> = {}): Area {
  const data: Record<string, unknown> = structuredClone(initial)
  return {
    get: async (keys) => Object.fromEntries(keys.filter((k) => k in data).map((k) => [k, structuredClone(data[k])])),
    set: async (items) => void Object.assign(data, structuredClone(items)),
  }
}

/** chrome.storage.local inside the extension; in-memory when the popup is opened as a plain page. */
export const defaultArea = (): Area => (typeof chrome !== 'undefined' && chrome.storage?.local ? chrome.storage.local : memoryArea())

const KEYS = Object.keys(DEFAULT_STATE) as (keyof ExtensionState)[]

/** Reads the whole state, filling anything missing with defaults so older stored data keeps working. */
export async function loadState(area: Area): Promise<ExtensionState> {
  const stored = (await area.get(KEYS)) as Partial<ExtensionState>
  return {
    ...DEFAULT_STATE,
    ...stored,
    // The hosted server moved to its own domain; same server and data, so the stored credential still works.
    ...(stored.serverUrl === HOSTED_SERVER_OLD_URL ? { serverUrl: HOSTED_SERVER_URL } : {}),
    preferences: { ...DEFAULT_STATE.preferences, ...(stored.preferences ?? {}) },
  }
}

export async function savePreferences(area: Area, patch: Partial<Preferences>): Promise<Preferences> {
  const next = { ...(await loadState(area)).preferences, ...patch }
  await area.set({ preferences: next })
  return next
}
