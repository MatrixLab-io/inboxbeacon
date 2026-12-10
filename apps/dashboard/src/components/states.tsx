import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Inbox, Plug } from 'lucide-react'
import { useStore } from '../state/store'
import type { TrackedEmail } from '@inboxbeacon/ui'
import { Button, EmptyState, ErrorState, Panel, Skeleton } from '@inboxbeacon/ui'

export function useConnectProvider() {
  const { connectProvider, toast, demo } = useStore()
  return () => {
    connectProvider()
    toast(
      demo
        ? 'Zoho Mail connected. This is simulated in the prototype.'
        : 'Zoho Mail opened in a new tab. InboxBeacon connects once your mailbox loads.',
    )
  }
}

export function NoProvider() {
  const connect = useConnectProvider()
  return (
    <EmptyState
      icon={<Plug size={22} />}
      title="Connect a mail provider"
      body="InboxBeacon needs a connected provider before it can track emails. Zoho Mail is supported first."
      action={
        <Button variant="primary" onClick={connect}>
          Connect Zoho Mail
        </Button>
      }
    />
  )
}

export function NoEmails() {
  return (
    <EmptyState
      icon={<Inbox size={22} />}
      title="No tracked emails yet"
      body="Send an email from Zoho Mail with tracking on and it will appear here."
      action={
        <Link
          to="/settings?tab=tracking"
          className="inline-flex h-9 items-center rounded-control border border-line bg-surface px-3.5 text-sm font-medium hover:bg-sunken"
        >
          Check tracking preferences
        </Link>
      }
    />
  )
}

export function PageSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-24 w-full" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2" />
        <Skeleton className="h-72" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  )
}

/** Wraps a data screen with the shared loading, error, no-provider and empty states. */
export function Gate({ skeleton, children }: { skeleton?: ReactNode; children: (emails: TrackedEmail[]) => ReactNode }) {
  const { view, retry } = useStore()
  if (view.state === 'loading') return <>{skeleton ?? <PageSkeleton />}</>
  if (view.state === 'error') return <ErrorState onRetry={retry} />
  if (view.emails.length === 0) return <Panel>{view.providerConnected ? <NoEmails /> : <NoProvider />}</Panel>
  return <>{children(view.emails)}</>
}
