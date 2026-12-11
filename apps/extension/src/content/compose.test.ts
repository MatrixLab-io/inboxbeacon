// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { HOSTED_SERVER_OLD_URL, HOSTED_SERVER_URL } from '../api'
import { editorBody, findEditor, insertPixel, parseAddress, readCompose, removePixels, SELECTORS } from './compose'

const SERVER = 'https://t.example'

/** A compose window shaped like the one observed in Zoho Mail. */
function compose({ richText = true } = {}): HTMLElement {
  document.body.innerHTML = `
    <div class="zmCompose">
      <div class="zmCRow zmCActions"><div class="zmCRBlk">
        <button data-testid="com_send">Send</button><button data-testid="com_send_later">Send Later</button>
      </div></div>
      <div class="zmCRow zmCRfRt"><button data-testid="com_cur_from_address">Sam Carter &lt;sam@carter.example&gt;</button></div>
      <div class="zmCRow"><span data-testid="com_To_label">To</span>
        <div role="listbox">
          <div class="zmCB" role="option" aria-label="priya@example.com"><span class="zmCBTextBox">"Priya Nair" &lt;priya@example.com&gt;</span></div>
          <div class="zmCB" role="option" aria-label="leila@example.com"><span class="zmCBTextBox">leila@example.com</span></div>
          <input data-testid="com_To_field" />
        </div></div>
      <div class="zmCRow"><div role="listbox">
          <div class="zmCB" role="option"><span class="zmCBTextBox">"Tomás Herrera" &lt;tomas@example.com&gt;</span></div>
          <input data-testid="com_Cc_field" /></div></div>
      <div class="zmCRow zmHideD"><div role="listbox"><input data-testid="com_Bcc_field" /></div></div>
      <div class="zmCRow subject-field" data-testid="com_subject_field"><input value="  Invoice #1042  " /></div>
      ${richText ? '<div class="ze"><iframe class="ze_area"></iframe></div>' : '<textarea class="plain"></textarea>'}
    </div>`
  const root = document.querySelector<HTMLElement>(SELECTORS.compose)!
  const frame = root.querySelector<HTMLIFrameElement>(SELECTORS.editor)
  if (frame) {
    const body = frame.contentDocument!.body
    body.className = 'ze_body'
    body.setAttribute('contenteditable', 'true')
    body.innerHTML = '<div>Hello</div><div class="zmail_signature_below">Sam</div>'
  }
  return root
}

describe('parseAddress', () => {
  it('reads the forms Zoho Mail shows', () => {
    expect(parseAddress('"Priya Nair" <priya@example.com>')).toEqual({ name: 'Priya Nair', email: 'priya@example.com' })
    expect(parseAddress('MatrixLab HQ <hq@example.com>')).toEqual({ name: 'MatrixLab HQ', email: 'hq@example.com' })
    expect(parseAddress(' leila@example.com ')).toEqual({ name: 'leila@example.com', email: 'leila@example.com' })
    expect(parseAddress('<a@example.com>')).toEqual({ name: 'a@example.com', email: 'a@example.com' })
  })

  it('returns null when there is no address', () => {
    for (const bad of ['', 'Priya Nair', 'two words@example.com here', '<>']) expect(parseAddress(bad)).toBeNull()
  })
})

describe('readCompose', () => {
  it('reads subject, sender and recipients with their roles', () => {
    expect(readCompose(compose())).toEqual({
      subject: 'Invoice #1042',
      from: { name: 'Sam Carter', email: 'sam@carter.example' },
      recipients: [
        { name: 'Priya Nair', email: 'priya@example.com', role: 'to' },
        { name: 'leila@example.com', email: 'leila@example.com', role: 'to' },
        { name: 'Tomás Herrera', email: 'tomas@example.com', role: 'cc' },
      ],
    })
  })

  it('returns empty values instead of failing when the page has changed', () => {
    document.body.innerHTML = '<div class="zmCompose"></div>'
    expect(readCompose(document.querySelector(SELECTORS.compose)!)).toEqual({ subject: '', from: null, recipients: [] })
  })
})

describe('tracking image', () => {
  let body: HTMLElement
  beforeEach(() => {
    body = editorBody(compose())!
  })

  it('finds the rich text editor, and nothing in plain text mode', () => {
    expect(body.className).toBe('ze_body')
    expect(editorBody(compose({ richText: false }))).toBeNull()
  })

  it('says why the editor is unusable', () => {
    expect(findEditor(compose({ richText: false }))).toEqual({ problem: 'no-editor-frame' })
    const root = compose()
    editorBody(root)!.setAttribute('contenteditable', 'false')
    expect(findEditor(root)).toEqual({ problem: 'not-editable' })
  })

  it('falls back to the frame window when contentDocument is null', () => {
    const root = compose()
    const frame = root.querySelector<HTMLIFrameElement>(SELECTORS.editor)!
    const doc = frame.contentDocument!
    Object.defineProperty(frame, 'contentDocument', { value: null })
    Object.defineProperty(frame, 'contentWindow', { value: { document: doc } })
    expect(findEditor(root)).toEqual({ body: doc.body })
  })

  it('reports a frame that throws when read', () => {
    const root = compose()
    Object.defineProperty(root.querySelector(SELECTORS.editor)!, 'contentDocument', {
      get() {
        throw new DOMException('Blocked a frame', 'SecurityError')
      },
    })
    expect(findEditor(root)).toEqual({ problem: 'frame-not-readable' })
  })

  it('does not treat a read-only editor as usable', () => {
    body.setAttribute('contenteditable', 'false')
    expect(editorBody(document.querySelector(SELECTORS.compose)!)).toBeNull()
  })

  it('adds one visible-to-mail-clients 1x1 image at the end of the message', () => {
    insertPixel(body, SERVER, `${SERVER}/o/abc.gif`)
    const img = body.lastElementChild as HTMLImageElement
    expect(img.outerHTML).toBe(`<img src="${SERVER}/o/abc.gif" width="1" height="1" alt="">`)
    expect(body.querySelectorAll('img')).toHaveLength(1)
  })

  it('never leaves two tracking images, and keeps the user’s own images', () => {
    body.insertAdjacentHTML('afterbegin', '<img src="https://photos.example/cat.png">')
    insertPixel(body, SERVER, `${SERVER}/o/first.gif`)
    insertPixel(body, SERVER, `${SERVER}/o/second.gif`)
    expect([...body.querySelectorAll('img')].map((i) => i.getAttribute('src'))).toEqual([
      'https://photos.example/cat.png',
      `${SERVER}/o/second.gif`,
    ])
  })

  it('removes only this server’s tracking images', () => {
    body.insertAdjacentHTML('beforeend', `<img src="https://photos.example/cat.png"><img src="${SERVER}.evil.example/o/x.gif">`)
    insertPixel(body, SERVER, `${SERVER}/o/abc.gif`)
    expect(removePixels(body, SERVER)).toBe(1)
    expect(body.querySelectorAll('img')).toHaveLength(2)
    expect(removePixels(body, SERVER)).toBe(0)
  })

  it('removes the hosted server\u2019s tracking images on its old address too', () => {
    body.insertAdjacentHTML('beforeend', `<img src="${HOSTED_SERVER_OLD_URL}/o/old.gif">`)
    insertPixel(body, HOSTED_SERVER_URL, `${HOSTED_SERVER_URL}/o/new.gif`)
    expect([...body.querySelectorAll('img')].map((i) => i.getAttribute('src'))).toEqual([`${HOSTED_SERVER_URL}/o/new.gif`])
  })
})
