// CSS stops the CSS animations for reduced motion; SVG animations need pausing too.
import { onPage } from './page'

onPage(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('svg').forEach((svg) => svg.pauseAnimations())
  }
})
