import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Ban, Bot, ChevronDown, Circle, Info, MailOpen, TriangleAlert, X } from 'lucide-react'
import { STATUS_LABEL } from './lib'
import type { TrackingStatus } from './types'

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

/* ---------- Button ---------- */
const BUTTON_VARIANT = {
  primary: 'bg-primary text-on-primary hover:opacity-90',
  secondary: 'bg-surface text-fg border border-line shadow-lift hover:bg-sunken',
  ghost: 'text-muted hover:bg-sunken hover:text-fg',
  danger: 'bg-surface text-danger border border-line hover:bg-sunken',
  dangerSolid: 'bg-danger text-surface hover:opacity-90',
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof BUTTON_VARIANT
  size?: 'sm' | 'md'
}

export function Button({ variant = 'secondary', size = 'md', className, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-control font-medium whitespace-nowrap transition-colors disabled:opacity-50',
        size === 'sm' ? 'h-9 px-3 text-[13px]' : 'h-11 px-4 text-sm',
        BUTTON_VARIANT[variant],
        className,
      )}
    />
  )
}

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={cx(
        'inline-grid size-10 shrink-0 place-items-center rounded-full border border-edge bg-surface text-muted shadow-lift transition-colors hover:text-fg',
        className,
      )}
    >
      {children}
    </button>
  )
}

/* ---------- Panel ---------- */
export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cx('rounded-panel border border-edge bg-surface shadow-panel', className)}>
      {title && (
        <header className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-4 py-2">
          <h2 className="text-sm font-semibold">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

/* ---------- Status badge: always icon + label, never colour alone ---------- */
const STATUS_ICON = { detected: MailOpen, automated: Bot, none: Circle, unavailable: Ban }

/** Icon colour for a status: its own `--st-<status>-ic` when set, otherwise its text colour. */
export const statusIconColor = (status: TrackingStatus) => `var(--st-${status}-ic, var(--st-${status}-fg))`

export function StatusBadge({ status }: { status: TrackingStatus }) {
  const Icon = STATUS_ICON[status]
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap"
      style={{ color: `var(--st-${status}-fg)`, background: `var(--st-${status}-bg)` }}
    >
      <Icon size={13} strokeWidth={2.2} style={{ color: statusIconColor(status) }} aria-hidden />
      {STATUS_LABEL[status]}
    </span>
  )
}

export function StatusIcon({ status, size = 16 }: { status: TrackingStatus; size?: number }) {
  const Icon = STATUS_ICON[status]
  return (
    <span
      className="inline-grid shrink-0 place-items-center rounded-full"
      style={{ color: statusIconColor(status), background: `var(--st-${status}-bg)`, width: size * 2, height: size * 2 }}
    >
      <Icon size={size} strokeWidth={2} aria-hidden />
    </span>
  )
}

/* ---------- Form controls ---------- */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx('relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-50', checked ? 'bg-accent' : 'bg-line')}
    >
      <span
        className={cx(
          'absolute top-0.5 left-0.5 size-4 rounded-full bg-surface shadow-sm transition-transform',
          checked && 'translate-x-4',
        )}
      />
    </button>
  )
}

export function Select<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
  disabled,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  label: string
  className?: string
  disabled?: boolean
}) {
  return (
    <span className={cx('relative inline-block', className)}>
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-9 w-full appearance-none rounded-control border border-line bg-surface pr-8 pl-3 text-sm text-fg hover:bg-sunken disabled:opacity-50 disabled:hover:bg-surface"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-subtle" aria-hidden />
    </span>
  )
}

export function SettingRow({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3.5">
      <div className="min-w-0 flex-1 basis-64">
        <div className="font-medium">{title}</div>
        {description && <div className="mt-0.5 max-w-[62ch] text-[13px] text-muted">{description}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

/* ---------- Tabs ---------- */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: { id: T; label: string; count?: number }[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-5 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            '-mb-px flex items-center gap-1.5 border-b-2 px-0.5 pb-2.5 text-sm font-medium whitespace-nowrap transition-colors',
            value === t.id ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg',
          )}
        >
          {t.label}
          {t.count != null && t.count > 0 && <span className="tnum rounded-full bg-sunken px-1.5 text-xs text-muted">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

/* ---------- Menu (dropdown) ---------- */
export function Menu({
  button,
  children,
  align = 'right',
  width = 'w-64',
}: {
  button: (o: { open: boolean; toggle: () => void }) => ReactNode
  children: (close: () => void) => ReactNode
  align?: 'left' | 'right'
  width?: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      {button({ open, toggle: () => setOpen((o) => !o) })}
      {open && (
        <div
          className={cx(
            'pop-in absolute top-full z-40 mt-2 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-panel border border-line bg-surface shadow-panel',
            align === 'right' ? 'right-0' : 'left-0',
            width,
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}

export function MenuItem({ selected, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        'flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-sunken',
        selected ? 'font-medium text-fg' : 'text-muted',
        className,
      )}
    >
      {children}
    </button>
  )
}

/* ---------- Dialog ---------- */
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
  badge,
  wide,
  plainFooter,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer: ReactNode
  /** Shown under the title, e.g. a status pill. */
  badge?: ReactNode
  /** 480px instead of 448px. */
  wide?: boolean
  /** Footer without its top rule, for dialogs whose body already ends in a divider or note. */
  plainFooter?: boolean
}) {
  const id = useId()
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    panel.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      prev?.focus()
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-ink-deep/60" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        className={cx(
          'pop-in relative w-full rounded-panel border border-line bg-surface shadow-[0_18px_48px_rgb(21_23_58/0.3)] outline-none',
          wide ? 'max-w-[480px]' : 'max-w-md',
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 pt-4">
          <div className="min-w-0">
            <h2 id={id} className="text-base font-semibold">
              {title}
            </h2>
            {badge && <div className="mt-2">{badge}</div>}
          </div>
          <IconButton label="Close dialog" onClick={onClose} className="-mt-1 -mr-2 size-8">
            <X size={16} />
          </IconButton>
        </div>
        <div className="px-5 pt-2 pb-5 text-muted">{children}</div>
        <div className={cx('flex justify-end gap-2 px-5', plainFooter ? 'pb-4' : 'border-t border-line py-3')}>{footer}</div>
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel,
  danger,
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  body: ReactNode
  confirmLabel: string
  danger?: boolean
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant={danger ? 'dangerSolid' : 'primary'}
            onClick={() => {
              onConfirm()
              onClose()
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {body}
    </Dialog>
  )
}

/* ---------- Feedback ---------- */
export function Callout({ tone = 'info', children }: { tone?: 'info' | 'warn'; children: ReactNode }) {
  const Icon = tone === 'warn' ? TriangleAlert : Info
  return (
    <div className="flex gap-2.5 rounded-control bg-sunken px-3 py-2.5 text-[13px] text-muted">
      <Icon
        size={16}
        className="mt-0.5 shrink-0"
        style={{ color: tone === 'warn' ? 'var(--st-automated-fg)' : 'var(--ib-accent)' }}
        aria-hidden
      />
      <div className="max-w-[72ch]">{children}</div>
    </div>
  )
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-full bg-sunken text-muted">{icon}</div>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-1 max-w-[44ch] text-muted">{body}</p>
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <Panel>
      <EmptyState
        icon={<TriangleAlert size={22} style={{ color: 'var(--st-unavailable-fg)' }} />}
        title="Tracking data couldn’t be loaded"
        body="The tracking server didn’t respond. Your local history is safe. Check your connection, then try again."
        action={
          <Button variant="primary" onClick={onRetry}>
            Try again
          </Button>
        }
      />
    </Panel>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('skeleton', className)} />
}

export interface Toast {
  id: number
  title?: string
  message: string
}

export function Toaster({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-20 z-[60] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2 lg:bottom-4"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pop-in pointer-events-auto flex items-start gap-3 rounded-panel bg-ink px-3.5 py-3 text-[13px] text-white shadow-[0_18px_40px_-12px_rgb(21_23_58/0.5)] dark:bg-hero"
        >
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-beam" aria-hidden />
          <div className="min-w-0 flex-1">
            {t.title && <div className="font-semibold">{t.title}</div>}
            <div className={t.title ? 'text-white/80' : ''}>{t.message}</div>
          </div>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => onDismiss(t.id)}
            className="-m-1 rounded p-1 text-white/60 hover:text-white"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}
