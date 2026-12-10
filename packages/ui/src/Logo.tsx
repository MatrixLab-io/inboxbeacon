import { cx } from './ui'

/**
 * The InboxBeacon mark: a lowercase "b" for Beacon. The stem is the tower,
 * the bowl is a signal ring and the dot is the light. The ring radiates and
 * the dot beats unless the viewer prefers reduced motion.
 */
export function Mark({ size = 30, animated = true }: { size?: number; animated?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0" style={{ borderRadius: Math.round(size * 0.27) }}>
      <rect width="32" height="32" fill="#4F46E5" />
      <g fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round">
        {animated && <circle className="logo-ripple" cx="17" cy="19" r="6.2" strokeWidth="1.5" />}
        <path d="M10 6.5V25.2" />
        <circle cx="17" cy="19" r="6.2" />
      </g>
      <circle className={animated ? 'logo-dot' : undefined} cx="17" cy="19" r="2.3" fill="#FFC53D" />
    </svg>
  )
}

export function Logo({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <Mark size={size} />
      <span className="text-base font-bold tracking-[-0.01em]">InboxBeacon</span>
    </span>
  )
}

/** Beacon signal arcs, the brand motif behind hero surfaces. */
export function Arcs({ size = 150, color = '#FFC53D', className }: { size?: number; color?: string; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      stroke={color}
      strokeWidth="1.2"
      aria-hidden
      className={cx('arcs pointer-events-none absolute right-0 bottom-0', className)}
    >
      <circle cx="100" cy="100" r="30" />
      <circle cx="100" cy="100" r="52" />
      <circle cx="100" cy="100" r="74" />
      <circle cx="100" cy="100" r="96" />
    </svg>
  )
}
