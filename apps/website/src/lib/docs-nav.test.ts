import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { DOC_ORDER } from './docs-nav'

describe('docs sidebar', () => {
  const files = readdirSync(fileURLToPath(new URL('../content/docs', import.meta.url)))
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.replace(/\.md$/, ''))

  it('lists every docs page exactly once', () => {
    const ids = DOC_ORDER.map((d) => d.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual([...files].sort())
  })
})
