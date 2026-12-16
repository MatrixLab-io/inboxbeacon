import { onPage } from './page'

onPage((signal) => {
  const navbar = document.querySelector<HTMLElement>('[data-navbar]')
  if (navbar) {
    const onScroll = () => navbar.classList.toggle('is-scrolled', window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true, signal })

    const btn = navbar.querySelector<HTMLButtonElement>('[data-menu-btn]')
    const panel = navbar.querySelector<HTMLElement>('#menu')
    const setOpen = (open: boolean) => {
      if (!btn || !panel) return
      btn.setAttribute('aria-expanded', String(open))
      panel.hidden = !open
      btn.querySelector<HTMLElement>('[data-open]')!.hidden = open
      btn.querySelector<HTMLElement>('[data-close]')!.hidden = !open
    }
    btn?.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'))
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' && btn?.getAttribute('aria-expanded') === 'true') {
          setOpen(false)
          btn.focus()
        }
      },
      { signal },
    )
    document.addEventListener(
      'click',
      (e) => {
        if (btn?.getAttribute('aria-expanded') === 'true' && !navbar.contains(e.target as Node)) setOpen(false)
      },
      { signal },
    )
  }
})
