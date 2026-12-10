import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Download, Search, SearchX, Trash2, X } from 'lucide-react'
import { Gate } from '../components/states'
import { Button, ConfirmDialog, cx, EmptyState, Menu, MenuItem, Panel, Select, Skeleton, StatusBadge } from '@inboxbeacon/ui'
import {
  DAY,
  detectedOpens,
  download,
  firstOpen,
  fmtDateTime,
  lastOpen,
  recipientLabel,
  STATUS_LABEL,
  statusOf,
  toCsv,
} from '@inboxbeacon/ui'
import { useStore } from '../state/store'
import type { TrackedEmail, TrackingStatus } from '@inboxbeacon/ui'

type SortKey = 'subject' | 'recipient' | 'sent' | 'status' | 'first' | 'last' | 'opens'
type RangeKey = 'all' | '7' | '30' | 'custom'
const PAGE_SIZE = 10

const STATUS_OPTIONS: { value: 'all' | TrackingStatus; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  ...(Object.keys(STATUS_LABEL) as TrackingStatus[]).map((s) => ({ value: s, label: STATUS_LABEL[s] })),
]

const RANGE_OPTIONS: { value: RangeKey; label: string }[] = [
  { value: 'all', label: 'Any date' },
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: 'custom', label: 'Custom range' },
]

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'sent', label: 'Sort by date sent' },
  { value: 'subject', label: 'Sort by subject' },
  { value: 'recipient', label: 'Sort by recipient' },
  { value: 'status', label: 'Sort by status' },
  { value: 'opens', label: 'Sort by detected opens' },
]

function sortValue(e: TrackedEmail, key: SortKey): string | number {
  switch (key) {
    case 'subject':
      return e.subject.toLowerCase()
    case 'recipient':
      return e.recipients[0].name.toLowerCase()
    case 'sent':
      return e.sentAt
    case 'status':
      return STATUS_LABEL[statusOf(e)]
    case 'first':
      return firstOpen(e) ?? -1
    case 'last':
      return lastOpen(e) ?? -1
    case 'opens':
      return detectedOpens(e).length
  }
}

const TEXT_KEYS: SortKey[] = ['subject', 'recipient', 'status']

function Body({ emails }: { emails: TrackedEmail[] }) {
  const { deleteEmails, toast } = useStore()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'all' | TrackingStatus>('all')
  const [range, setRange] = useState<RangeKey>('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'sent', dir: -1 })
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [confirming, setConfirming] = useState(false)

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const now = Date.now()
    const min =
      range === '7' || range === '30'
        ? now - Number(range) * DAY
        : range === 'custom' && from
          ? new Date(`${from}T00:00`).getTime()
          : -Infinity
    const max = range === 'custom' && to ? new Date(`${to}T23:59:59`).getTime() : Infinity
    return emails
      .filter((e) => status === 'all' || statusOf(e) === status)
      .filter((e) => e.sentAt >= min && e.sentAt <= max)
      .filter(
        (e) =>
          !q ||
          e.subject.toLowerCase().includes(q) ||
          e.recipients.some((r) => r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q)),
      )
      .sort((a, b) => {
        const av = sortValue(a, sort.key)
        const bv = sortValue(b, sort.key)
        return (av < bv ? -1 : av > bv ? 1 : 0) * sort.dir
      })
  }, [emails, query, status, range, from, to, sort])

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const pageRows = rows.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE)
  const filtered = query !== '' || status !== 'all' || range !== 'all'
  const chosen = emails.filter((e) => selected.has(e.id))
  const allOnPage = pageRows.length > 0 && pageRows.every((e) => selected.has(e.id))

  const resetPage =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v)
      setPage(0)
    }
  const clearFilters = () => {
    setQuery('')
    setStatus('all')
    setRange('all')
    setFrom('')
    setTo('')
    setPage(0)
  }
  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const togglePage = () =>
    setSelected((s) => {
      const n = new Set(s)
      pageRows.forEach((e) => (allOnPage ? n.delete(e.id) : n.add(e.id)))
      return n
    })
  const changeSort = (key: SortKey) =>
    setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : TEXT_KEYS.includes(key) ? 1 : -1 }))

  const exportRows = (list: TrackedEmail[], format: 'csv' | 'json') => {
    if (format === 'csv') download('inboxbeacon-history.csv', toCsv(list), 'text/csv')
    else download('inboxbeacon-history.json', JSON.stringify(list, null, 2), 'application/json')
    toast(`Exported ${list.length} ${list.length === 1 ? 'email' : 'emails'} as ${format.toUpperCase()}.`)
  }

  // Only subject and recipient get a share of the width; the other columns fit their content.
  const th = (key: SortKey, label: string, right = false, width?: string) => {
    const active = sort.key === key
    const Icon = active ? (sort.dir === 1 ? ArrowUp : ArrowDown) : ChevronsUpDown
    return (
      <th
        aria-sort={active ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}
        className={cx('px-3 py-2.5 font-medium whitespace-nowrap', right && 'text-right', width)}
      >
        <button
          type="button"
          onClick={() => changeSort(key)}
          className={cx('inline-flex items-center gap-1 whitespace-nowrap hover:text-fg', active && 'text-fg')}
        >
          {label}
          <Icon size={13} className={active ? '' : 'opacity-50'} aria-hidden />
        </button>
      </th>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-56">
          <span className="sr-only">Search by subject or recipient</span>
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-subtle" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => resetPage(setQuery)(e.target.value)}
            placeholder="Search by subject or recipient"
            className="h-9 w-full rounded-control border border-line bg-surface pr-3 pl-9 text-sm placeholder:text-subtle"
          />
        </label>
        <Select label="Filter by status" value={status} onChange={resetPage(setStatus)} options={STATUS_OPTIONS} />
        <Select label="Filter by date sent" value={range} onChange={resetPage(setRange)} options={RANGE_OPTIONS} />
        {range === 'custom' && (
          <span className="inline-flex items-center gap-1.5 text-[13px] text-muted">
            <input
              type="date"
              aria-label="From date"
              value={from}
              max={to || undefined}
              onChange={(e) => resetPage(setFrom)(e.target.value)}
              className="h-9 rounded-control border border-line bg-surface px-2 text-sm text-fg"
            />
            to
            <input
              type="date"
              aria-label="To date"
              value={to}
              min={from || undefined}
              onChange={(e) => resetPage(setTo)(e.target.value)}
              className="h-9 rounded-control border border-line bg-surface px-2 text-sm text-fg"
            />
          </span>
        )}
        <Select
          className="md:hidden"
          label="Sort"
          value={SORT_OPTIONS.some((o) => o.value === sort.key) ? sort.key : 'sent'}
          onChange={(k) => changeSort(k)}
          options={SORT_OPTIONS}
        />
        {filtered && (
          <Button variant="ghost" onClick={clearFilters}>
            <X size={15} />
            Clear filters
          </Button>
        )}
        <Menu
          width="w-48"
          button={({ toggle: t, open }) => (
            <Button onClick={t} aria-expanded={open} disabled={rows.length === 0}>
              <Download size={15} />
              Export
            </Button>
          )}
        >
          {(close) => (
            <div className="py-1.5">
              <MenuItem
                onClick={() => {
                  exportRows(rows, 'csv')
                  close()
                }}
              >
                Export as CSV
              </MenuItem>
              <MenuItem
                onClick={() => {
                  exportRows(rows, 'json')
                  close()
                }}
              >
                Export as JSON
              </MenuItem>
            </div>
          )}
        </Menu>
      </div>

      {/* Bulk actions */}
      {selected.size > 0 && (
        <div className="pop-in flex flex-wrap items-center gap-2 rounded-panel bg-ink px-4 py-2 text-white dark:bg-hero">
          <span className="tnum mr-auto font-medium">{selected.size} selected</span>
          <Button
            size="sm"
            variant="ghost"
            className="text-white/80 hover:bg-white/10 hover:text-white"
            onClick={() => exportRows(chosen, 'csv')}
          >
            <Download size={14} />
            Export selected
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-white/80 hover:bg-white/10 hover:text-white"
            onClick={() => setConfirming(true)}
          >
            <Trash2 size={14} />
            Delete
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-white/80 hover:bg-white/10 hover:text-white"
            onClick={() => setSelected(new Set())}
          >
            Clear selection
          </Button>
        </div>
      )}

      <Panel>
        {rows.length === 0 ? (
          <EmptyState
            icon={<SearchX size={22} />}
            title="No emails match these filters"
            body="Try a different search term, status or date range."
            action={<Button onClick={clearFilters}>Clear filters</Button>}
          />
        ) : (
          <>
            {/* The table needs about 768px; below that the list layout is used, whatever the window width. */}
            <div className="@container/rows">
              <div className="@container hidden overflow-x-auto @3xl/rows:block">
                <table className="w-full text-[13px]">
                  <thead className="border-b border-line text-left text-muted">
                    <tr>
                      <th className="w-12 py-2.5 pl-6">
                        <input
                          type="checkbox"
                          aria-label="Select all emails on this page"
                          checked={allOnPage}
                          onChange={togglePage}
                          className="size-4 accent-[var(--ib-accent)]"
                        />
                      </th>
                      {th('subject', 'Subject', false, 'w-[34%] min-w-[150px] @4xl:min-w-[220px]')}
                      {th('recipient', 'Recipient', false, 'w-[16%] min-w-[110px] @4xl:min-w-[140px]')}
                      {th('sent', 'Date sent')}
                      {th('status', 'Tracking status')}
                      {/* Open times show only when the table is wide enough; the email's page always shows them. */}
                      {th('first', 'First detected open', false, 'hidden @5xl:table-cell')}
                      {th('last', 'Last detected open', false, 'hidden @6xl:table-cell')}
                      {th('opens', 'Detected opens', true, 'pr-6')}
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map((e) => (
                      <tr
                        key={e.id}
                        onClick={() => navigate(`/history/${e.id}`)}
                        className={cx(
                          'cursor-pointer border-b border-line last:border-0 hover:bg-sunken',
                          selected.has(e.id) && 'bg-sunken',
                        )}
                      >
                        <td className="py-2.5 pl-6" onClick={(ev) => ev.stopPropagation()}>
                          <input
                            type="checkbox"
                            aria-label={`Select “${e.subject}”`}
                            checked={selected.has(e.id)}
                            onChange={() => toggle(e.id)}
                            className="size-4 accent-[var(--ib-accent)]"
                          />
                        </td>
                        <td className="max-w-0 px-3 py-2.5">
                          <Link
                            to={`/history/${e.id}`}
                            title={e.subject}
                            onClick={(ev) => ev.stopPropagation()}
                            className="block truncate text-sm font-medium hover:underline"
                          >
                            {e.subject}
                          </Link>
                        </td>
                        <td className="max-w-0 px-3 py-2.5 text-muted">
                          <span
                            className="block truncate"
                            title={e.recipients.map((r) => (r.name ? `${r.name} <${r.email}>` : r.email)).join(', ')}
                          >
                            {recipientLabel(e)}
                          </span>
                        </td>
                        <td className="tnum px-3 py-2.5 whitespace-nowrap text-muted">{fmtDateTime(e.sentAt)}</td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <StatusBadge status={statusOf(e)} />
                        </td>
                        <td className="tnum hidden px-3 py-2.5 whitespace-nowrap text-muted @5xl:table-cell">
                          {fmtDateTime(firstOpen(e))}
                        </td>
                        <td className="tnum hidden px-3 py-2.5 whitespace-nowrap text-muted @6xl:table-cell">{fmtDateTime(lastOpen(e))}</td>
                        <td className="tnum px-3 py-2.5 pr-6 text-right font-medium">{detectedOpens(e).length}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* List: narrow panels */}
              <ul className="divide-y divide-line @3xl/rows:hidden">
                {pageRows.map((e) => (
                  <li key={e.id} className="flex items-start gap-3 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Select “${e.subject}”`}
                      checked={selected.has(e.id)}
                      onChange={() => toggle(e.id)}
                      className="mt-1 size-4 accent-[var(--ib-accent)]"
                    />
                    <Link to={`/history/${e.id}`} className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{e.subject}</span>
                      <span className="block truncate text-[13px] text-muted">
                        To {recipientLabel(e)}, sent {fmtDateTime(e.sentAt)}
                      </span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-2">
                        <StatusBadge status={statusOf(e)} />
                        <span className="tnum text-xs text-muted">
                          {detectedOpens(e).length} detected {detectedOpens(e).length === 1 ? 'open' : 'opens'}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[13px] text-muted @3xl/rows:px-6">
                <span className="tnum">
                  {current * PAGE_SIZE + 1}–{current * PAGE_SIZE + pageRows.length} of {rows.length}{' '}
                  {rows.length === 1 ? 'email' : 'emails'}
                </span>
                <div className="flex items-center gap-2">
                  <span className="tnum">
                    Page {current + 1} of {pages}
                  </span>
                  <Button size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
                    <ChevronLeft size={15} />
                    Previous
                  </Button>
                  <Button size="sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
                    Next
                    <ChevronRight size={15} />
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </Panel>

      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          deleteEmails([...selected])
          toast(`Deleted ${selected.size} ${selected.size === 1 ? 'email' : 'emails'} from your history.`)
          setSelected(new Set())
        }}
        title={`Delete ${selected.size} ${selected.size === 1 ? 'email' : 'emails'} from history?`}
        body="Their tracking records and activity are removed from this browser and their tracking tokens are revoked. This can’t be undone."
        confirmLabel="Delete"
        danger
      />
    </div>
  )
}

function HistorySkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading tracking history">
      <div className="flex gap-2">
        <Skeleton className="h-9 flex-1" />
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-9 w-32" />
      </div>
      <Panel>
        <div className="divide-y divide-line">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3">
              <Skeleton className="size-4" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="hidden h-4 w-28 sm:block" />
              <Skeleton className="h-5 w-32 rounded-full" />
              <Skeleton className="hidden h-4 w-10 sm:block" />
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}

export default function History() {
  return <Gate skeleton={<HistorySkeleton />}>{(emails) => <Body emails={emails} />}</Gate>
}
