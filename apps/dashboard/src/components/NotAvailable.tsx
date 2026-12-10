import type { ReactNode } from 'react'

/** Wraps a disabled control for a setting the extension cannot apply yet. */
export function NotAvailable({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className="rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
        style={{ color: 'var(--st-none-fg)', background: 'var(--st-none-bg)' }}
      >
        Not available yet
      </span>
      {children}
    </div>
  )
}

/** Shows the control as is, or disabled with a "Not available yet" label. */
export function Gated({ on, children }: { on: boolean; children: (disabled: boolean) => ReactNode }) {
  return on ? <>{children(false)}</> : <NotAvailable>{children(true)}</NotAvailable>
}
