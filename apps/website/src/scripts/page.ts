/**
 * Runs `setup` on every page view: the first load and each client-side navigation
 * (Astro's ClientRouter swaps pages without a reload, so module scripts run only once).
 * Pass `signal` to window and document listeners: they are removed before the next page runs.
 */
export function onPage(setup: (signal: AbortSignal) => void): void {
  let controller: AbortController | undefined
  document.addEventListener('astro:page-load', () => {
    controller?.abort()
    controller = new AbortController()
    setup(controller.signal)
  })
}
