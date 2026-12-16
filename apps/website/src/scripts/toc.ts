// Marks the section being read in an on-this-page list.
import { onPage } from './page'

onPage((signal) => {
  const toc = document.querySelector<HTMLElement>('[data-toc]')
  if (toc) {
    const links = [...toc.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')]
    const targets = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter((el): el is HTMLElement => !!el)
    const mark = () => {
      let current = targets[0]
      for (const t of targets) if (t.getBoundingClientRect().top < 140) current = t
      links.forEach((a) => (a.hash.slice(1) === current?.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')))
    }
    mark()
    window.addEventListener('scroll', mark, { passive: true, signal })
  }
})
