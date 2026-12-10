// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CONTROL_TEXT, createControl, placeControl } from './control'

const SELECTORS = { send: '[data-testid="com_send"]', more: '[data-testid="com_more_options"]' }

/** The Send row as observed in Zoho Mail: buttons separated by pipe spans. */
function toolbar({ more = true } = {}) {
  document.body.innerHTML = `<div class="zmCompose"><div class="zmCRBlk">
    <button data-testid="com_send">Send</button><span class="zmseparator__x zmseparator--pipe__x"></span>
    <button data-testid="com_send_later">Send Later</button><span class="zmseparator__x zmseparator--pipe__x"></span>
    <button data-testid="SecureE_Compose_SecurePassIcon"></button>${more ? '<span class="zmseparator__x zmseparator--pipe__x"></span><button data-testid="com_more_options">⋮</button>' : ''}
  </div></div>`
  return document.querySelector('.zmCompose')!
}
const order = (root: Element) =>
  [...root.querySelector('.zmCRBlk')!.children].map((c) =>
    (c as HTMLElement).dataset.inboxbeacon === 'tracking'
      ? 'IB'
      : ((c as HTMLElement).dataset.testid ?? (c.className.includes('separator') ? '|' : '?')),
  )

describe('placeControl', () => {
  it('puts the icon and a copied separator just before the three-dot menu', () => {
    const root = toolbar()
    const control = createControl(document, () => {})
    expect(placeControl(root, control.element, SELECTORS)).toBe(true)
    expect(order(root)).toEqual([
      'com_send',
      '|',
      'com_send_later',
      '|',
      'SecureE_Compose_SecurePassIcon',
      '|',
      'IB',
      '|',
      'com_more_options',
    ])
  })

  it('falls back to the end of the row without a three-dot menu', () => {
    const root = toolbar({ more: false })
    placeControl(root, createControl(document, () => {}).element, SELECTORS)
    expect(order(root).at(-1)).toBe('IB')
  })

  it('reports when there is no toolbar', () => {
    document.body.innerHTML = '<div class="zmCompose"></div>'
    expect(placeControl(document.querySelector('.zmCompose')!, createControl(document, () => {}).element, SELECTORS)).toBe(false)
  })
})

describe('createControl', () => {
  let toggle: ReturnType<typeof vi.fn<() => void>>
  let control: ReturnType<typeof createControl>
  beforeEach(() => {
    const root = toolbar()
    toggle = vi.fn<() => void>()
    control = createControl(document, toggle)
    placeControl(root, control.element, SELECTORS)
  })
  const tip = () => document.querySelector<HTMLElement>('[role="tooltip"]')

  it('names each state, never by colour alone', () => {
    control.update('on')
    expect(control.element.getAttribute('aria-label')).toBe('Tracking on')
    expect(control.element.getAttribute('aria-pressed')).toBe('true')
    control.update('off')
    expect(control.element.getAttribute('aria-pressed')).toBe('false')
    control.update('unavailable')
    expect(control.element.getAttribute('aria-label')).toBe('Tracking unavailable')
    expect(control.element.getAttribute('aria-disabled')).toBe('true')
    expect(control.element.hasAttribute('aria-pressed')).toBe(false)
  })

  it('shows the green dot only when on', () => {
    const dot = () => control.element.querySelector<HTMLElement>('span[aria-hidden]')!.style.background
    control.update('on')
    expect(dot()).toMatch(/rgb\(0, 214, 69\)|#00D645/i)
    control.update('off')
    expect(dot()).not.toMatch(/rgb\(0, 214, 69\)|#00D645/i)
  })

  it('shows a tooltip on hover and focus that matches the state', () => {
    control.update('on')
    control.element.dispatchEvent(new MouseEvent('mouseenter'))
    expect(tip()!.style.display).toBe('block')
    expect(tip()!.textContent).toBe(CONTROL_TEXT.on.join(''))
    expect(control.element.getAttribute('aria-describedby')).toBe(tip()!.id)
    control.element.dispatchEvent(new MouseEvent('mouseleave'))
    expect(tip()!.style.display).toBe('none')
    control.element.dispatchEvent(new FocusEvent('focus'))
    expect(tip()!.style.display).toBe('block')
  })

  it('toggles on click, but not when unavailable', () => {
    control.update('on')
    control.element.click()
    expect(toggle).toHaveBeenCalledTimes(1)
    control.update('unavailable')
    control.element.click()
    expect(toggle).toHaveBeenCalledTimes(1)
  })

  it('removes the tooltip with the control', () => {
    control.element.dispatchEvent(new MouseEvent('mouseenter'))
    control.remove()
    expect(tip()).toBeNull()
    expect(document.querySelector('[data-inboxbeacon="tracking"]')).toBeNull()
  })
})
