import { onPage } from './page'

onPage(() => {
  document.querySelectorAll<HTMLElement>('[data-demo]').forEach((demo) => {
    const tabs = [...demo.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
    const select = (i: number) => {
      tabs.forEach((tab, k) => {
        const on = k === i
        tab.setAttribute('aria-selected', String(on))
        tab.tabIndex = on ? 0 : -1
        // Showing a pane again restarts its entrance animations.
        const pane = demo.querySelector<HTMLElement>(`#${tab.getAttribute('aria-controls')}`)
        if (pane) pane.hidden = !on
      })
    }
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i))
      tab.addEventListener('keydown', (e) => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
        if (!step) return
        const next = (i + step + tabs.length) % tabs.length
        select(next)
        tabs[next].focus()
      })
    })
  })
})
