import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, DEMO_SENDER } from '../data/mock'
import { demoSource } from './source'

describe('demoSource', () => {
  it('loads generated sample data with the demo sender', async () => {
    const source = demoSource(1_800_000_000_000)
    const snapshot = await source.load()
    expect(source.kind).toBe('demo')
    expect(snapshot.emails.length).toBeGreaterThan(0)
    expect(snapshot.settings).toEqual(DEFAULT_SETTINGS)
    expect(snapshot.account).toEqual(DEMO_SENDER)
  })

  it('keeps saved changes in memory', async () => {
    const source = demoSource(1_800_000_000_000)
    await source.save({ emails: [], settings: { ...DEFAULT_SETTINGS, quietHours: true } })
    const snapshot = await source.load()
    expect(snapshot.emails).toEqual([])
    expect(snapshot.settings.quietHours).toBe(true)
    expect(snapshot.notices.length).toBeGreaterThan(0)
  })
})
