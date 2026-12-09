import { Link } from 'react-router'
import { Hammer } from 'lucide-react'
import { EmptyState, Panel } from '../components/ui'

/** Placeholder for approved screens that have not been ported from the mockup yet. */
export default function NotBuilt({ screen }: { screen: string }) {
  return (
    <Panel>
      <EmptyState
        icon={<Hammer size={22} />}
        title={`${screen} is not built yet`}
        body="The design for this screen is approved. It is being ported from the mockup in its own issue and branch."
        action={
          <Link
            to="/"
            className="inline-flex h-11 items-center rounded-control border border-line bg-surface px-4 text-sm font-medium shadow-lift hover:bg-sunken"
          >
            Back to dashboard
          </Link>
        }
      />
    </Panel>
  )
}
