// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_STATE, loadState, memoryArea } from '../storage'
import { Popup } from './Popup'

// React only runs effects inside act() when this flag is set.
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement | null = null

async function render(stored: Record<string, unknown>) {
  const area = memoryArea({ ...DEFAULT_STATE, preferences: { ...DEFAULT_STATE.preferences, providerConnected: true }, ...stored })
  container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(<Popup area={area} />))
  return { area, root }
}

const card = () => container?.querySelector('section[aria-labelledby="notification-check-title"]') ?? null
const button = (label: string) => [...(container?.querySelectorAll('button') ?? [])].find((b) => b.textContent === label)
const click = async (label: string) => {
  const b = button(label)
  expect(b, label).toBeDefined()
  await act(async () => b?.click())
}

afterEach(() => {
  container?.remove()
  container = null
})

describe('popup notification check', () => {
  it('asks first, then hides for good when the user says Not now', async () => {
    const { area } = await render({})
    expect(card()?.textContent).toContain('Get notified when an email is opened')
    await click('Not now')
    expect(card()).toBeNull()
    expect((await loadState(area)).notificationCheck).toBe('done')
  })

  it('asks whether the test appeared and hides once confirmed', async () => {
    const { area } = await render({ notificationCheck: 'sent' })
    expect(card()?.textContent).toContain('Did a notification appear?')
    await click('Yes, I saw it')
    expect(card()).toBeNull()
    expect((await loadState(area)).notificationCheck).toBe('done')
  })

  it('shows how to allow notifications when nothing appeared', async () => {
    const { area } = await render({ notificationCheck: 'sent' })
    await click('No, nothing appeared')
    expect(card()?.textContent).toContain('Allow Chrome to show notifications')
    expect(card()?.textContent).toContain('System Settings → Notifications → Google Chrome → Allow')
    await click('Skip')
    expect((await loadState(area)).notificationCheck).toBe('done')
  })

  it('does not show the card once the check is done', async () => {
    await render({ notificationCheck: 'done' })
    expect(card()).toBeNull()
  })
})
