// Runs inside Zoho Mail's web app. It tells the extension when a signed-in
// mailbox is open, and adds tracking to messages sent from the compose window.
// It reads the compose window only: never the mailbox, other messages or contacts.
import { newToken, pixelUrl } from '../api'
import { EMAIL_SENT, PROVIDER_SEEN, type EmailSentMessage } from '../messages'
import { DEFAULT_STATE, type ExtensionState } from '../storage'
import { createControl, placeControl } from './control'
import { editorBody, findEditor, insertPixel, readCompose, removePixels, SELECTORS } from './compose'

const MAILBOX = '#zm_mainTab'
/** How long after pressing Send the compose window may take to close and still count as sent. */
const SENT_WITHIN_MS = 20_000
const NOT_RICH_TEXT = 'The message was not in rich text mode, so no tracking image could be added.'

const send = (message: unknown) => void chrome.runtime.sendMessage(message).catch(() => {})

async function settings(): Promise<{ serverUrl: string; trackNewEmails: boolean }> {
  const stored = (await chrome.storage.local.get(['serverUrl', 'preferences'])) as Partial<ExtensionState>
  return {
    serverUrl: stored.serverUrl ?? DEFAULT_STATE.serverUrl,
    trackNewEmails: stored.preferences?.trackNewEmails ?? DEFAULT_STATE.preferences.trackNewEmails,
  }
}

interface Pending {
  message: EmailSentMessage
  timer: number
}

async function attach(root: HTMLElement) {
  const { serverUrl, trackNewEmails } = await settings()
  if (!root.isConnected) return
  let tracking = trackNewEmails
  let pending: Pending | null = null

  // --- The visible control: tracking is never added silently.
  const control = createControl(document, () => {
    tracking = !tracking
    render()
  })
  const render = () => {
    const editor = findEditor(root)
    // Shown in bug reports: why the editor was judged unusable.
    control.element.dataset.editor = 'body' in editor ? 'ok' : editor.problem
    control.update(!('body' in editor) ? 'unavailable' : tracking ? 'on' : 'off')
  }
  if (!placeControl(root, control.element, SELECTORS)) return
  render()
  // The editor loads after the toolbar and can switch between rich and plain
  // text, so keep the control in step for as long as the window is open.
  const refresh = window.setInterval(() => {
    if (root.isConnected) return render()
    clearInterval(refresh)
    control.remove()
  }, 1000)

  const cancel = () => {
    if (!pending) return
    clearTimeout(pending.timer)
    pending = null
    const body = editorBody(root)
    if (body) removePixels(body, serverUrl)
  }

  /** Called the moment the user asks to send, before Zoho reads the message. */
  const prepare = () => {
    cancel()
    render()
    if (!tracking) return
    const details = readCompose(root)
    if (!details.from) return // The sender could not be read; do not guess.
    const base = {
      type: EMAIL_SENT,
      sentAt: Date.now(),
      subject: details.subject,
      from: details.from,
      recipients: details.recipients,
    } as const
    const body = editorBody(root)
    let message: EmailSentMessage
    if (body) {
      const token = newToken()
      insertPixel(body, serverUrl, pixelUrl(serverUrl, token))
      message = { ...base, token }
    } else {
      message = { ...base, token: null, unavailableReason: NOT_RICH_TEXT }
    }
    // If the window is still open after a while, the send did not go through
    // (for example a missing recipient): take the image out again.
    pending = { message, timer: window.setTimeout(cancel, SENT_WITHIN_MS) }
  }

  root.addEventListener(
    'click',
    (event) => {
      const target = event.target as Element | null
      if (target?.closest(SELECTORS.send)) prepare()
      else if (target?.closest(`${SELECTORS.sendLater}, ${SELECTORS.discard}`)) cancel()
    },
    true,
  )

  // The compose window leaving the page shortly after Send means the message went out.
  const closed = new MutationObserver(() => {
    if (root.isConnected) return
    closed.disconnect()
    if (!pending) return
    clearTimeout(pending.timer)
    send(pending.message)
    pending = null
  })
  closed.observe(document.body, { childList: true, subtree: true })
}

function watchComposes() {
  const seen = new WeakSet<Element>()
  const scan = () => {
    for (const root of document.querySelectorAll<HTMLElement>(SELECTORS.compose)) {
      if (seen.has(root) || !root.querySelector(SELECTORS.send)) continue
      seen.add(root)
      void attach(root)
    }
  }
  scan()
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true })
}

function whenMailboxLoads(run: () => void) {
  if (document.querySelector(MAILBOX)) return run()
  const observer = new MutationObserver(() => {
    if (!document.querySelector(MAILBOX)) return
    observer.disconnect()
    run()
  })
  observer.observe(document.documentElement, { childList: true, subtree: true })
}

whenMailboxLoads(() => {
  send({ type: PROVIDER_SEEN, provider: 'zoho' })
  watchComposes()
})
