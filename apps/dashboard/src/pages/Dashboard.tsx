import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { BellRing, ChevronRight, Database, Plug, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { Arcs } from '@inboxbeacon/ui'
import { Gate } from '../components/states'
import { cx, Panel, StatusBadge, StatusIcon } from '@inboxbeacon/ui'
import { DAY, detectedOpens, fmtDateTime, fmtDay, fmtRel, recipientLabel, startOfDay, statusOf } from '@inboxbeacon/ui'
import { useStore } from '../state/store'
import type { TrackedEmail } from '@inboxbeacon/ui'

type Range = 7 | 14 | 30
const RANGES: Range[] = [7, 14, 30]

interface DayBucket {
  start: number
  detected: number
  automated: number
}

function niceMax(n: number): number {
  if (n <= 4) return 4
  const step = n <= 10 ? 2 : n <= 20 ? 4 : 10
  return Math.ceil(n / step) * step
}

function OpensChart({ days }: { days: DayBucket[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = niceMax(Math.max(...days.map((d) => d.detected + d.automated)))
  const ticks = [max, max / 2, 0]
  const labelEvery = days.length > 14 ? 5 : days.length > 7 ? 2 : 1

  return (
    <div className="flex gap-2 pt-6">
      <div className="relative h-48 w-5 shrink-0 text-right text-[11px] text-subtle">
        {ticks.map((t, i) => (
          <span key={t} className="tnum absolute right-0 -translate-y-1/2" style={{ top: `${i * 50}%` }}>
            {t}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative h-48">
          {ticks.map((t, i) => (
            <div
              key={t}
              className={cx('absolute inset-x-0 border-t', i === 2 ? 'border-subtle/50' : 'border-line/70')}
              style={{ top: `${i * 50}%` }}
            />
          ))}
          <div className="absolute inset-0 flex items-end">
            {days.map((d, i) => {
              const total = d.detected + d.automated
              const active = hover === i
              return (
                <div
                  key={d.start}
                  tabIndex={0}
                  role="img"
                  aria-label={`${fmtDay(d.start)}: ${d.detected} detected opens, ${d.automated} possible automated opens`}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  className={cx(
                    'relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-[2px] rounded-t outline-offset-0',
                    active && 'bg-sunken',
                  )}
                >
                  {d.automated > 0 && (
                    <div
                      className="bar w-[min(22px,68%)] rounded-t-[4px] bg-series-2"
                      style={{ height: `${(d.automated / max) * 100}%` }}
                    />
                  )}
                  {d.detected > 0 && (
                    <div
                      className={cx('bar w-[min(22px,68%)] bg-series-1', d.automated === 0 && 'rounded-t-[4px]')}
                      style={{ height: `${(d.detected / max) * 100}%` }}
                    />
                  )}
                  {active && (
                    <div
                      className={cx(
                        'pointer-events-none absolute -top-5 z-10 w-52 rounded-control border border-line bg-surface p-2.5 text-left text-xs shadow-[0_8px_20px_rgb(10_24_38/0.16)]',
                        i < days.length / 3 ? 'left-0' : i > (days.length * 2) / 3 ? 'right-0' : 'left-1/2 -translate-x-1/2',
                      )}
                    >
                      <div className="mb-1.5 font-semibold">{fmtDay(d.start)}</div>
                      <div className="flex items-center gap-2">
                        <span className="size-2.5 rounded-[3px] bg-series-1" />
                        <span className="flex-1 text-muted">Detected opens</span>
                        <span className="tnum font-medium">{d.detected}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="size-2.5 rounded-[3px] bg-series-2" />
                        <span className="flex-1 text-muted">Possible automated</span>
                        <span className="tnum font-medium">{d.automated}</span>
                      </div>
                      {total === 0 && <div className="mt-1.5 text-subtle">No requests detected.</div>}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
        <div className="mt-1.5 flex text-[11px] text-subtle">
          {days.map((d, i) => (
            <div key={d.start} className="min-w-0 flex-1 text-center whitespace-nowrap">
              {(days.length - 1 - i) % labelEvery === 0 ? <span className="inline-block -translate-x-0">{fmtDay(d.start)}</span> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, note }: { label: string; value: string | number; note: string }) {
  return (
    <div className="px-4 py-4">
      <div className="text-[13px] text-muted">{label}</div>
      <div className="tnum mt-1 text-[28px] leading-none font-semibold tracking-tight">{value}</div>
      <div className="mt-1.5 text-xs text-subtle">{note}</div>
    </div>
  )
}

const SHORTCUTS = [
  { to: '/settings?tab=provider', label: 'Provider', icon: Plug },
  { to: '/settings?tab=tracking', label: 'Tracking preferences', icon: SlidersHorizontal },
  { to: '/settings?tab=privacy', label: 'Privacy', icon: ShieldCheck },
  { to: '/settings?tab=data', label: 'Your data', icon: Database },
]

function Body({ emails }: { emails: TrackedEmail[] }) {
  const { unread, settings } = useStore()
  const [range, setRange] = useState<Range>(14)
  const [asTable, setAsTable] = useState(false)

  const model = useMemo(() => {
    const now = Date.now()
    const today = startOfDay(now)
    const since = today - (range - 1) * DAY
    const inRange = emails.filter((e) => e.sentAt >= since)
    const events = emails.flatMap((e) => e.events.map((v) => ({ ...v, email: e }))).sort((a, b) => b.at - a.at)
    const recent = events.filter((v) => v.at >= since)
    const days: DayBucket[] = Array.from({ length: range }, (_, i) => ({ start: since + i * DAY, detected: 0, automated: 0 }))
    for (const v of recent) {
      const bucket = days[Math.floor((startOfDay(v.at) - since) / DAY + 0.5)]
      if (bucket) bucket[v.kind] += 1
    }
    return {
      days,
      tracked: inRange.length,
      withOpen: inRange.filter((e) => statusOf(e) === 'detected').length,
      detected: recent.filter((v) => v.kind === 'detected').length,
      automated: recent.filter((v) => v.kind === 'automated').length,
      feed: events.slice(0, 6),
    }
  }, [emails, range])

  const permission = settings.browserPermission

  return (
    <div className="rise space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">Activity for emails sent in the last {range} days.</p>
        <div role="group" aria-label="Time range" className="inline-flex rounded-control border border-line bg-surface p-0.5">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={range === r}
              onClick={() => setRange(r)}
              className={cx(
                'h-7 rounded-[5px] px-2.5 text-[13px] font-medium',
                range === r ? 'bg-primary text-on-primary' : 'text-muted hover:text-fg',
              )}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>

      <Panel className="overflow-hidden">
        <div className="grid grid-cols-2 divide-line max-md:[&>*:nth-child(-n+2)]:border-b max-md:[&>*:nth-child(odd)]:border-r md:grid-cols-4 md:divide-x [&>*]:border-line">
          <div className="relative overflow-hidden bg-ink px-4 py-4 text-white dark:bg-hero">
            <Arcs />
            <div className="relative text-[13px] text-white/70">Detected opens</div>
            <div className="tnum relative mt-1 text-[34px] leading-none font-bold tracking-tight">{model.detected}</div>
            <div className="relative mt-1.5 text-xs text-white/70">Tracking image requests</div>
          </div>
          <Stat label="Tracked emails" value={model.tracked} note="Sent with tracking on" />
          <Stat
            label="Emails with a detected open"
            value={model.tracked ? `${Math.round((model.withOpen / model.tracked) * 100)}%` : '–'}
            note={`${model.withOpen} of ${model.tracked} emails`}
          />
          <Stat label="Possible automated opens" value={model.automated} note="Proxies, scanners, pre-fetch" />
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Opens per day"
          action={
            <button type="button" onClick={() => setAsTable((v) => !v)} className="text-[13px] font-medium text-accent hover:underline">
              {asTable ? 'Show chart' : 'Show as table'}
            </button>
          }
        >
          <div className="p-4">
            {asTable ? (
              <div className="max-h-64 overflow-auto">
                <table className="w-full text-[13px]">
                  <thead className="sticky top-0 bg-surface text-left text-muted">
                    <tr>
                      <th className="py-1.5 font-medium">Day</th>
                      <th className="py-1.5 text-right font-medium">Detected opens</th>
                      <th className="py-1.5 text-right font-medium">Possible automated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...model.days].reverse().map((d) => (
                      <tr key={d.start} className="border-t border-line">
                        <td className="py-1.5">{fmtDay(d.start)}</td>
                        <td className="tnum py-1.5 text-right">{d.detected}</td>
                        <td className="tnum py-1.5 text-right">{d.automated}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
                  <span className="inline-flex items-center gap-2">
                    <span className="size-2.5 rounded-[3px] bg-series-1" />
                    Detected opens
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="size-2.5 rounded-[3px] bg-series-2" />
                    Possible automated opens
                  </span>
                </div>
                <OpensChart days={model.days} />
              </>
            )}
          </div>
        </Panel>

        <Panel title="Recent recipient activity">
          <ul className="divide-y divide-line">
            {model.feed.map((v) => {
              const who = v.email.recipients.find((p) => p.id === v.recipientId)?.name
              return (
                <li key={v.id}>
                  <Link to={`/history/${v.email.id}`} className="flex items-start gap-2.5 px-4 py-2.5 hover:bg-sunken">
                    <StatusIcon status={v.kind} size={13} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium">{who ?? 'Recipient not attributable'}</span>
                      <span className="block truncate text-xs text-muted">{v.email.subject}</span>
                    </span>
                    <span className="tnum shrink-0 text-xs text-subtle">{fmtRel(v.at)}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Recent tracked emails"
          action={
            <Link to="/history" className="text-[13px] font-medium text-accent hover:underline">
              View all history
            </Link>
          }
        >
          <ul className="divide-y divide-line">
            {emails.slice(0, 5).map((e) => (
              <li key={e.id}>
                <Link
                  to={`/history/${e.id}`}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-2.5 hover:bg-sunken sm:grid-cols-[1fr_auto_5.5rem]"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{e.subject}</span>
                    <span className="block truncate text-xs text-muted">
                      To {recipientLabel(e)}, sent {fmtDateTime(e.sentAt)}
                    </span>
                  </span>
                  <StatusBadge status={statusOf(e)} />
                  <span className="tnum hidden text-right text-[13px] text-muted sm:block">
                    {detectedOpens(e).length} {detectedOpens(e).length === 1 ? 'open' : 'opens'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="space-y-4">
          <Panel title="Notifications">
            <div className="flex items-start gap-3 p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sunken text-muted">
                <BellRing size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-medium">{unread === 0 ? 'You’re all caught up' : `${unread} unread`}</div>
                <div className="text-[13px] text-muted">
                  Browser notifications are {permission === 'granted' ? 'on' : permission === 'denied' ? 'blocked' : 'off'}.
                </div>
                <Link to="/notifications" className="mt-2 inline-block text-[13px] font-medium text-accent hover:underline">
                  Open notification center
                </Link>
              </div>
            </div>
          </Panel>
          <Panel title="Settings">
            <ul className="py-1">
              {SHORTCUTS.map((s) => (
                <li key={s.to}>
                  <Link to={s.to} className="flex items-center gap-2.5 px-4 py-2 text-muted hover:bg-sunken hover:text-fg">
                    <s.icon size={16} aria-hidden />
                    <span className="flex-1">{s.label}</span>
                    <ChevronRight size={15} className="text-subtle" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  return <Gate>{(emails) => <Body emails={emails} />}</Gate>
}
