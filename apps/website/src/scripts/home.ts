// Home page interactions: the hero turns towards the pointer, the cube light follows it, and Copy copies.
import { onPage } from './page'

onPage(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const fine = window.matchMedia('(pointer: fine)').matches

  const stage = document.querySelector<HTMLElement>('[data-hero]')
  const turn = stage?.querySelector<HTMLElement>('.hero-turn')
  if (stage && turn && fine && !reduce) {
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      turn.style.setProperty('--ry', `${-22 + x * 56}deg`)
      turn.style.setProperty('--rx', `${14 - y * 26}deg`)
    })
    stage.addEventListener('pointerleave', () => {
      turn.style.removeProperty('--rx')
      turn.style.removeProperty('--ry')
    })
  }

  const cubes = document.querySelector<HTMLElement>('[data-cubes]')
  const spot = cubes?.querySelector<SVGRadialGradientElement>('#gPtr')
  if (cubes && spot && fine) {
    // The SVG's viewBox is 64 34 472 380.
    cubes.addEventListener('pointermove', (e) => {
      const r = cubes.getBoundingClientRect()
      spot.setAttribute('cx', String(64 + ((e.clientX - r.left) / r.width) * 472))
      spot.setAttribute('cy', String(34 + ((e.clientY - r.top) / r.height) * 380))
      cubes.dataset.ptr = ''
    })
    cubes.addEventListener('pointerleave', () => delete cubes.dataset.ptr)
  }

  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((btn) => {
    const label = btn.querySelector<HTMLElement>('[data-label]')
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy ?? '')
        if (label) label.textContent = 'Copied'
      } catch {
        if (label) label.textContent = 'Copy failed'
      }
      setTimeout(() => label && (label.textContent = 'Copy'), 2000)
    })
  })
})
