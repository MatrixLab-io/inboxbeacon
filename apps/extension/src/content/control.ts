/**
 * The tracking control shown in Zoho Mail's compose toolbar: the InboxBeacon
 * mark with a status dot, and a tooltip on hover and focus. Styles are inline
 * so nothing leaks into or out of Zoho's page.
 */

export type ControlState = 'on' | 'off' | 'unavailable'

const ON_GREEN = '#00D645'
const OFF_GREY = '#9AA0AE'

export const CONTROL_TEXT: Record<ControlState, [title: string, detail: string]> = {
  on: ['Tracking on', 'InboxBeacon adds a small tracking image when you press Send. Click to turn off for this email.'],
  off: ['Tracking off', 'This email will not be tracked. Click to turn on.'],
  unavailable: ['Tracking unavailable', 'Only rich text messages can be tracked.'],
}

const MARK =
  '<svg width="20" height="20" viewBox="0 0 32 32" aria-hidden="true" focusable="false" style="display:block">' +
  '<rect width="32" height="32" rx="8.5" fill="#4F46E5"/>' +
  '<g fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"><path d="M10 6.5V25.2"/><circle cx="17" cy="19" r="6.2"/></g>' +
  '<circle cx="17" cy="19" r="2.3" fill="#FFC53D"/></svg>'

/** The first non-transparent background behind an element, so the dot's ring matches the toolbar. */
export function backgroundBehind(el: Element | null): string {
  for (let node = el; node; node = node.parentElement) {
    const colour = getComputedStyle(node).backgroundColor
    if (colour && colour !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(colour)) return colour
  }
  return '#FFFFFF'
}

export interface Control {
  element: HTMLButtonElement
  update(state: ControlState): void
  /** Removes the control and its tooltip from the page. */
  remove(): void
}

export function createControl(doc: Document, onToggle: () => void): Control {
  const button = doc.createElement('button')
  button.type = 'button'
  button.dataset.inboxbeacon = 'tracking'
  button.style.cssText =
    'position:relative;display:inline-grid;place-items:center;width:30px;height:27px;margin:0 2px;padding:0;border:0;border-radius:3px;background:transparent;cursor:pointer;vertical-align:middle'
  button.innerHTML = MARK
  const icon = button.firstElementChild as SVGElement

  const dot = doc.createElement('span')
  dot.setAttribute('aria-hidden', 'true')
  dot.style.cssText =
    'position:absolute;right:2px;bottom:1px;box-sizing:border-box;width:11px;height:11px;border-radius:50%;border:2px solid #fff'
  button.append(dot)

  const tip = doc.createElement('div')
  tip.setAttribute('role', 'tooltip')
  tip.id = `inboxbeacon-tip-${Math.random().toString(36).slice(2, 10)}`
  tip.style.cssText =
    'position:fixed;z-index:2147483647;max-width:240px;padding:7px 10px;border-radius:6px;background:#15173A;color:#fff;font:12px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.18);pointer-events:none;display:none'
  const tipTitle = doc.createElement('strong')
  tipTitle.style.cssText = 'display:block;font-weight:600'
  const tipDetail = doc.createElement('span')
  tipDetail.style.opacity = '.85'
  tip.append(tipTitle, tipDetail)
  button.setAttribute('aria-describedby', tip.id)

  let state: ControlState = 'off'

  const show = () => {
    if (!tip.isConnected) doc.body.append(tip)
    tip.style.display = 'block'
    const r = button.getBoundingClientRect()
    const width = tip.offsetWidth
    const left = Math.min(Math.max(8, r.left + r.width / 2 - width / 2), (doc.defaultView?.innerWidth ?? 1024) - width - 8)
    tip.style.left = `${left}px`
    tip.style.top = `${r.bottom + 8}px`
  }
  const hide = () => {
    tip.style.display = 'none'
  }
  const hover = (on: boolean) => {
    button.style.background = on && state !== 'unavailable' ? 'rgba(128,128,128,.16)' : 'transparent'
  }
  button.addEventListener('mouseenter', () => (hover(true), show()))
  button.addEventListener('mouseleave', () => (hover(false), hide()))
  button.addEventListener('focus', show)
  button.addEventListener('blur', hide)
  button.addEventListener('keydown', (e) => e.key === 'Escape' && hide())
  button.addEventListener('click', () => {
    if (state === 'unavailable') return
    onToggle()
    if (tip.style.display === 'block') show()
  })

  return {
    element: button,
    update(next) {
      state = next
      const [title, detail] = CONTROL_TEXT[next]
      button.setAttribute('aria-label', title)
      if (next === 'unavailable') {
        button.removeAttribute('aria-pressed')
        button.setAttribute('aria-disabled', 'true')
      } else {
        button.setAttribute('aria-pressed', String(next === 'on'))
        button.removeAttribute('aria-disabled')
      }
      button.dataset.state = next
      button.style.cursor = next === 'unavailable' ? 'default' : 'pointer'
      icon.style.opacity = next === 'on' ? '1' : '.5'
      dot.style.borderColor = backgroundBehind(button.parentElement)
      dot.style.background =
        next === 'on'
          ? ON_GREEN
          : next === 'off'
            ? OFF_GREY
            : `linear-gradient(135deg, transparent 40%, ${OFF_GREY} 40% 60%, transparent 60%), ${dot.style.borderColor}`
      dot.style.boxShadow = next === 'unavailable' ? `inset 0 0 0 1.5px ${OFF_GREY}` : 'none'
      tipTitle.textContent = title
      tipDetail.textContent = detail
    },
    remove() {
      button.remove()
      tip.remove()
    },
  }
}

/**
 * Puts the control in Zoho's toolbar just before the three-dot menu, with a
 * separator copied from Zoho's own. Falls back to the end of the Send row.
 * Returns false when there is no toolbar to place it in.
 */
export function placeControl(root: Element, control: HTMLElement, selectors: { send: string; more: string }): boolean {
  const row = root.querySelector(selectors.send)?.parentElement
  if (!row) return false
  const more = root.querySelector(selectors.more)
  const anchor = more ? [...row.children].find((child) => child === more || child.contains(more)) : undefined
  if (!anchor) {
    row.append(control)
    return true
  }
  const separator = row.querySelector('[class*="separator"]')?.cloneNode(false) as HTMLElement | undefined
  row.insertBefore(control, anchor)
  if (separator) {
    separator.dataset.inboxbeacon = 'separator'
    row.insertBefore(separator, anchor)
  }
  return true
}
