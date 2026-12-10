import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Bot, ChevronLeft, MailOpen, SearchX, Send, Trash2 } from 'lucide-react'
import { Gate } from '../components/states'
import { Button, Callout, ConfirmDialog, EmptyState, Panel, Skeleton, StatusBadge } from '@inboxbeacon/ui'
import {
  automatedOpens,
  detectedOpens,
  firstOpen,
  fmtDate,
  fmtDateTime,
  fmtDuration,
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
              {timeline(email).map((entry, i, all) => (
                <TimelineItem key={entry.id} entry={entry} last={i === all.length - 1} />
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

const ENTRY: Record<TimelineEntry['kind'], { status: TrackingStatus; Icon: typeof Send }> = {
  sent: { status: 'none', Icon: Send },
  automated: { status: 'automated', Icon: Bot },
  detected: { status: 'detected', Icon: MailOpen },
}

function TimelineItem({ entry, last }: { entry: TimelineEntry; last: boolean }) {
  const { status, Icon } = ENTRY[entry.kind]
  return (
    <li className="flex gap-3">
      <div className="flex flex-col items-center">
        <span
          className="grid size-[30px] shrink-0 place-items-center rounded-full"
          style={{ color: `var(--st-${status}-ic, var(--st-${status}-fg))`, background: `var(--st-${status}-bg)` }}
        >
          <Icon size={14} aria-hidden />
        </span>
        {!last && <span className="my-1 w-0.5 flex-1 bg-line" />}
      </div>
      <div className={last ? 'min-w-0 flex-1' : 'min-w-0 flex-1 pb-[18px]'}>
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5">
          <span className="font-medium">{entry.title}</span>
          <time dateTime={new Date(entry.at).toISOString()} className="tnum font-mono text-xs text-muted">
            {fmtStamp(entry.at)}
          </time>
        </div>
        {entry.text && <div className="mt-0.5 max-w-[64ch] text-[13px] text-muted">{entry.text}</div>}
      </div>
    </li>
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
