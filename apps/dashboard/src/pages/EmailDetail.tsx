import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Bot, ChevronLeft, ChevronRight, MailOpen, SearchX, Send, Trash2 } from 'lucide-react'
import { Gate } from '../components/states'
import { Button, Callout, ConfirmDialog, cx, Dialog, EmptyState, Panel, Skeleton, StatusBadge, statusIconColor } from '@inboxbeacon/ui'
import {
  automatedOpens,
  detectedOpens,
  firstOpen,
  fmtDate,
  fmtDateTime,
  fmtDuration,
  fmtElapsed,
  fmtFull,
  fmtLong,
  fmtRel,
  fmtStamp,
  lastOpen,
  recipientActivity,
  statusOf,
  timeline,
  tokenExpiresAt,
  type RecipientActivity,
  type TimelineEntry,
} from '@inboxbeacon/ui'
import { useStore } from '../state/store'
import type { TrackedEmail, TrackingStatus } from '@inboxbeacon/ui'

export default function EmailDetail() {
  const { id } = useParams()
  return (
    <Gate skeleton={<DetailSkeleton />}>
      {(emails) => {
        const email = emails.find((e) => e.id === id)
        return email ? <Detail email={email} /> : <NotFound />
      }}
    </Gate>
  )
}

function BackLink() {
  return (
    <Link to="/history" className="inline-flex min-h-8 items-center gap-1 self-start text-[13px] font-medium text-accent hover:underline">
      <ChevronLeft size={15} aria-hidden />
      Tracking history
    </Link>
  )
}

function NotFound() {
  return (
    <div className="flex flex-col gap-4">
      <BackLink />
      <Panel>
        <EmptyState
          icon={<SearchX size={22} />}
          title="This email isn’t in your history"
          body="It may have been deleted, or the link is from another browser. Tracking history is stored only in the browser it was sent from."
        />
      </Panel>
    </div>
  )
}

function Detail({ email }: { email: TrackedEmail }) {
  const { settings, revokeEmail, deleteEmails, toast } = useStore()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState<'stop' | 'delete' | null>(null)
  const [shown, setShown] = useState<TimelineEntry | null>(null)

  const status = statusOf(email)
  const first = firstOpen(email)
  const last = lastOpen(email)
  const opens = detectedOpens(email).length
  const automated = automatedOpens(email).length
  const shared = email.sendMode === 'shared'
  const many = email.recipients.length > 1
  const none = status === 'unavailable' ? 'Not tracked' : 'None yet'

  return (
    <div className="rise flex flex-col gap-4">
      <BackLink />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-[1_1_420px]">
          <h2 className="mb-2 text-[22px] leading-tight font-semibold tracking-[-0.01em] [overflow-wrap:anywhere]">{email.subject}</h2>
          <StatusBadge status={status} />
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setConfirm('stop')} disabled={email.revoked || status === 'unavailable'}>
            {email.revoked ? 'Tracking stopped' : 'Stop tracking'}
          </Button>
          <Button variant="danger" onClick={() => setConfirm('delete')}>
            <Trash2 size={15} aria-hidden />
            Delete record
          </Button>
        </div>
      </div>

      {status === 'unavailable' ? (
        <Callout tone="warn">{email.unavailableReason}</Callout>
      ) : email.revoked ? (
        <Callout tone="warn">Tracking is stopped for this email. New opens are not recorded. Activity recorded earlier is kept.</Callout>
      ) : (
        <Callout>
          A detected open means the tracking image in this email was requested. It is a strong signal, not proof that a person read the
          email.
        </Callout>
      )}

      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-4">
          <Panel className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] overflow-hidden">
            <Stat
              label="First detected open"
              value={fmtDateTime(first)}
              note={first == null ? none : `${fmtDuration(first - email.sentAt)} after sending`}
            />
            <Stat label="Last detected open" value={fmtDateTime(last)} note={last == null ? none : fmtRel(last)} />
            <Stat
              label="Total detected opens"
              value={opens}
              note={
                status === 'unavailable'
                  ? 'Not tracked'
                  : automated
                    ? `Plus ${automated} possible automated ${automated === 1 ? 'open' : 'opens'}`
                    : 'No possible automated opens'
              }
            />
          </Panel>

          <Panel title="Recipient activity timeline">
            <ol className="px-4 pt-4 pb-4">
              {timeline(email)
                .reverse()
                .map((entry, i, all) => (
                  <TimelineItem key={entry.id} entry={entry} latest={i === 0} last={i === all.length - 1} onOpen={() => setShown(entry)} />
                ))}
            </ol>
          </Panel>
        </div>

        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <Panel title="Details">
            <dl className="divide-y divide-line">
              <Row label="From">
                {email.from.name}
                <br />
                <span className="font-mono text-xs text-muted">{email.from.email}</span>
              </Row>
              <Row label="Sent">{fmtLong(email.sentAt)}</Row>
              <Row label="Provider">Zoho Mail</Row>
              <Row label="Sending">
                {!many ? 'One recipient' : shared ? 'One copy shared by all recipients' : 'Separate copy per recipient'}
              </Row>
              {status !== 'unavailable' && (
                <>
                  <Row label="Tracking token">
                    <span className="font-mono text-xs">{email.tokenId}</span>
                  </Row>
                  <Row label={email.revoked ? 'Token' : 'Token expires'}>
                    {email.revoked ? 'Revoked' : fmtDate(tokenExpiresAt(email, Number(settings.tokenExpiry)))}
                  </Row>
                </>
              )}
            </dl>
          </Panel>

          <Panel title="Recipients">
            <div className="divide-y divide-line">
              {recipientActivity(email).map((a) => (
                <Person key={a.recipient.id} activity={a} tracked={status !== 'unavailable'} />
              ))}
              {many && status !== 'unavailable' && (
                <div className="px-4 py-3">
                  <Callout>
                    {shared
                      ? 'This email was sent as one shared copy, so an open can’t be tied to a recipient.'
                      : 'Opens are tied to a recipient only because each one received their own copy. A single shared copy can’t show who opened it.'}
                  </Callout>
                </div>
              )}
            </div>
          </Panel>
        </div>
      </div>

      <EventDialog email={email} entry={shown} onClose={() => setShown(null)} />
      <ConfirmDialog
        open={confirm === 'stop'}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          revokeEmail(email.id)
          toast('Tracking stopped for this email.')
        }}
        title="Stop tracking this email?"
        body="Its tracking token is revoked, so new opens are not recorded. Activity recorded so far is kept. This can’t be undone."
        confirmLabel="Stop tracking"
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          deleteEmails([email.id])
          toast('Deleted 1 email from your history.')
          navigate('/history')
        }}
        title="Delete this email from history?"
        body="Its tracking record and activity are removed from this browser and its tracking token is revoked. This can’t be undone."
        confirmLabel="Delete"
        danger
      />
    </div>
  )
}

function Stat({ label, value, note }: { label: string; value: ReactNode; note: string }) {
  return (
    <div className="border-r border-line p-4 last:border-r-0">
      <div className="text-[13px] text-muted">{label}</div>
      <div className="tnum mt-1 text-xl font-semibold">{value}</div>
      <div className="mt-1 text-xs text-subtle">{note}</div>
    </div>
  )
}

const ENTRY: Record<TimelineEntry['kind'], { status: TrackingStatus; label: string; Icon: typeof Send }> = {
  sent: { status: 'none', label: 'Email sent', Icon: Send },
  automated: { status: 'automated', label: 'Possible automated open', Icon: Bot },
  detected: { status: 'detected', label: 'Detected open', Icon: MailOpen },
}

function TimelineItem({ entry, latest, last, onOpen }: { entry: TimelineEntry; latest: boolean; last: boolean; onOpen: () => void }) {
  const { status, Icon } = ENTRY[entry.kind]
  return (
    <li className="flex gap-3">
      <div className="flex flex-col items-center">
        <span
          className="grid size-[30px] shrink-0 place-items-center rounded-full"
          style={{ color: statusIconColor(status), background: `var(--st-${status}-bg)` }}
        >
          {latest ? <Icon size={15} strokeWidth={2.75} aria-hidden /> : <Icon size={14} aria-hidden />}
        </span>
        {!last && <span className="my-1 w-0.5 flex-1 bg-line" />}
      </div>
      <div className={last ? 'min-w-0 flex-1' : 'min-w-0 flex-1 pb-4'}>
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5">
          <span className={latest ? 'font-bold' : 'font-medium'}>{entry.title}</span>
          <time
            dateTime={new Date(entry.at).toISOString()}
            className={cx('tnum font-mono text-xs', latest ? 'font-semibold text-fg' : 'text-muted')}
          >
            {fmtStamp(entry.at)}
          </time>
        </div>
        <button
          type="button"
          onClick={onOpen}
          aria-haspopup="dialog"
          className="mt-1.5 inline-flex items-center gap-0.5 rounded-full bg-soft py-[3px] pr-1.5 pl-2.5 text-xs font-medium text-accent transition-colors hover:bg-[color-mix(in_srgb,var(--ib-soft),var(--ib-accent)_8%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          View details
          <ChevronRight size={14} aria-hidden />
        </button>
      </div>
    </li>
  )
}

function EventDialog({ email, entry, onClose }: { email: TrackedEmail; entry: TimelineEntry | null; onClose: () => void }) {
  const kind = entry ? ENTRY[entry.kind] : null
  return (
    <Dialog
      open={entry != null}
      onClose={onClose}
      title={entry?.title ?? ''}
      wide
      plainFooter
      badge={
        kind && (
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-[9px] py-0.5 text-xs font-medium whitespace-nowrap"
            style={{ color: `var(--st-${kind.status}-fg)`, background: `var(--st-${kind.status}-bg)` }}
          >
            <span className="size-[7px] rounded-full" style={{ background: statusIconColor(kind.status) }} aria-hidden />
            {kind.label}
          </span>
        )
      }
      footer={<Button onClick={onClose}>Close</Button>}
    >
      {entry && (
        <div className="pt-1 text-fg">
          <dl>
            <EventRow label="When">
              <span className="tnum font-mono text-xs">{fmtFull(entry.at)}</span>
            </EventRow>
            <EventRow label="After sending">{entry.kind === 'sent' ? 'At sending' : fmtElapsed(entry.at - email.sentAt)}</EventRow>
            <EventRow label="Recipient">
              <EventRecipient email={email} entry={entry} />
            </EventRow>
            <EventRow label="Counted as">{entry.counted}</EventRow>
            <EventRow label="Tracking token">
              <span className="font-mono text-xs">{email.tokenId}</span>
            </EventRow>
          </dl>
          <div className="border-t border-line pt-2.5">
            <div className="text-[13px] text-muted">What happened</div>
            <p className="mt-0.5">{entry.text}</p>
          </div>
          <div className="pt-3">
            <Callout>{entry.note}</Callout>
          </div>
        </div>
      )}
    </Dialog>
  )
}

function EventRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-t border-line py-[9px]">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 text-right [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

function EventRecipient({ email, entry }: { email: TrackedEmail; entry: TimelineEntry }) {
  const { recipients, sendMode } = email
  if (entry.kind === 'sent') {
    if (recipients.length === 1) return <PersonLine name={recipients[0].name} email={recipients[0].email} />
    return (
      <>
        {recipients.map((r) => `${r.name} (${ROLE[r.role]})`).join(', ')}
        <br />
        <span className="text-muted">{sendMode === 'shared' ? 'One shared copy' : 'A separate copy each'}</span>
      </>
    )
  }
  if (!entry.recipient) return <>Shared copy, can’t be attributed</>
  return (
    <PersonLine name={recipients.length > 1 ? `${entry.recipient.name}, own copy` : entry.recipient.name} email={entry.recipient.email} />
  )
}

function PersonLine({ name, email }: { name: string; email: string }) {
  return (
    <>
      {name}
      <br />
      <span className="font-mono text-xs text-muted">{email}</span>
    </>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-[9px]">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 text-right [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

const ROLE = { to: 'To', cc: 'Cc', bcc: 'Bcc' }

function Person({ activity, tracked }: { activity: RecipientActivity; tracked: boolean }) {
  const { recipient, opens, last } = activity
  const note = !tracked
    ? 'Not tracked'
    : opens == null
      ? 'Shared copy, opens can’t be attributed'
      : opens === 0
        ? 'No detected open'
        : `${opens} detected ${opens === 1 ? 'open' : 'opens'}, last ${fmtDateTime(last)}`
  return (
    <div className="px-4 py-2.5">
      <div className="flex justify-between gap-3">
        <span className="font-medium">{recipient.name}</span>
        <span className="text-xs text-muted">{ROLE[recipient.role]}</span>
      </div>
      <div className="font-mono text-xs text-muted [overflow-wrap:anywhere]">{recipient.email}</div>
      <div className="mt-1 text-[13px] text-muted">{note}</div>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading email details">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-11 w-full" />
      <div className="flex flex-wrap gap-4">
        <div className="flex flex-[2_1_520px] flex-col gap-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
        <div className="flex flex-[1_1_300px] flex-col gap-4">
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      </div>
    </div>
  )
}
