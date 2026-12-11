/**
 * Reading and changing Zoho Mail's compose window. Zoho does not document
 * this page structure, so every lookup is here, in one place, and every
 * function copes with the element being missing.
 */
import type { Person, Recipient } from '@inboxbeacon/ui'
import { serverAddresses } from '../api'

export const SELECTORS = {
  compose: '.zmCompose',
  actions: '.zmCActions',
  send: '[data-testid="com_send"]',
  sendLater: '[data-testid="com_send_later"]',
  more: '[data-testid="com_more_options"]',
  discard: '[data-testid="com_DiscardDraft_Icon"]',
  from: '[data-testid="com_cur_from_address"]',
  subject: '[data-testid="com_subject_field"] input',
  editor: 'iframe.ze_area',
  recipientText: '.zmCBTextBox',
} as const

const FIELDS = [
  ['to', '[data-testid="com_To_field"]'],
  ['cc', '[data-testid="com_Cc_field"]'],
  ['bcc', '[data-testid="com_Bcc_field"]'],
] as const

/** Parses `"Name" <a@b.c>`, `Name <a@b.c>` or a bare address. Null when there is no address. */
export function parseAddress(text: string): Person | null {
  const value = text.trim()
  const angled = /^(.*)<([^<>\s]+@[^<>\s]+)>$/.exec(value)
  const email = angled ? angled[2] : /^[^<>\s"]+@[^<>\s"]+$/.test(value) ? value : null
  if (!email) return null
  const name = angled
    ? angled[1]
        .trim()
        .replace(/^"(.*)"$/, '$1')
        .trim()
    : ''
  return { name: name || email, email }
}

export interface ComposeDetails {
  subject: string
  from: Person | null
  recipients: Omit<Recipient, 'id'>[]
}

export function readCompose(root: Element): ComposeDetails {
  const recipients: Omit<Recipient, 'id'>[] = []
  for (const [role, selector] of FIELDS) {
    const row = root.querySelector(selector)?.closest('.zmCRow')
    for (const chip of row?.querySelectorAll(SELECTORS.recipientText) ?? []) {
      const person = parseAddress(chip.textContent ?? '')
      if (person) recipients.push({ ...person, role })
    }
  }
  return {
    subject: root.querySelector<HTMLInputElement>(SELECTORS.subject)?.value.trim() ?? '',
    from: parseAddress(root.querySelector(SELECTORS.from)?.textContent ?? ''),
    recipients,
  }
}

export type EditorProblem = 'no-editor-frame' | 'frame-not-readable' | 'no-document' | 'not-editable'

/**
 * Finds the editable body of the rich text editor, or says why it could not:
 * plain text mode, an editor that is still loading, or a page that has changed.
 */
export function findEditor(root: Element): { body: HTMLElement } | { problem: EditorProblem } {
  const frame = root.querySelector<HTMLIFrameElement>(SELECTORS.editor)
  if (!frame) return { problem: 'no-editor-frame' }
  let doc: Document | null | undefined
  try {
    // contentDocument can be null in a content script while the frame's window is still reachable.
    doc = frame.contentDocument ?? frame.contentWindow?.document
  } catch {
    return { problem: 'frame-not-readable' }
  }
  const body = doc?.body
  if (!body) return { problem: 'no-document' }
  return body.getAttribute('contenteditable') === 'true' ? { body } : { problem: 'not-editable' }
}

/** The editable body of the rich text editor, or null. See findEditor for the reason. */
export function editorBody(root: Element): HTMLElement | null {
  const found = findEditor(root)
  return 'body' in found ? found.body : null
}

const isPixel = (img: HTMLImageElement, serverUrl: string) => {
  const src = img.getAttribute('src') ?? ''
  return serverAddresses(serverUrl).some((address) => src.startsWith(`${address}/o/`))
}

/** Removes any tracking image of this server, on any of its addresses, from the message. Returns how many were removed. */
export function removePixels(body: HTMLElement, serverUrl: string): number {
  const found = [...body.querySelectorAll('img')].filter((img) => isPixel(img, serverUrl))
  for (const img of found) img.remove()
  return found.length
}

/** Puts exactly one tracking image at the end of the message. */
export function insertPixel(body: HTMLElement, serverUrl: string, url: string): void {
  removePixels(body, serverUrl)
  const img = body.ownerDocument.createElement('img')
  img.setAttribute('src', url)
  img.setAttribute('width', '1')
  img.setAttribute('height', '1')
  img.setAttribute('alt', '')
  body.appendChild(img)
}
