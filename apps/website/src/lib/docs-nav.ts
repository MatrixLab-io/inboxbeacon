// Docs sidebar, in reading order. Each id is a file in src/content/docs; href entries link elsewhere.
export interface NavItem {
  id?: string
  href?: string
  label: string
}

export const DOCS_NAV: { group: string; items: NavItem[] }[] = [
  {
    group: 'Getting started',
    items: [
      { id: 'introduction', label: 'Introduction' },
      { id: 'install', label: '1. Install the extension' },
      { id: 'connect-zoho-mail', label: '2. Connect Zoho Mail' },
      { id: 'first-tracked-email', label: '3. Send a tracked email' },
      { id: 'check-for-opens', label: '4. Check for opens' },
    ],
  },
  {
    group: 'How it works',
    items: [
      { id: 'tracking-statuses', label: 'Tracking statuses' },
      { id: 'several-recipients', label: 'Emails to several people' },
      { id: 'automated-opens', label: 'Possible automated opens' },
      { id: 'limits', label: 'What open tracking can’t tell' },
    ],
  },
  {
    group: 'Using InboxBeacon',
    items: [
      { id: 'use-cases', label: 'Use cases' },
      { id: 'dashboard-and-history', label: 'Dashboard and history' },
      { id: 'notifications', label: 'Notifications' },
      { id: 'stop-tracking-and-delete', label: 'Stop tracking and delete' },
    ],
  },
  {
    group: 'Self-hosting',
    items: [
      { id: 'deploy-your-own-server', label: 'Deploy your own server' },
      { id: 'point-the-extension-at-it', label: 'Point the extension at it' },
    ],
  },
  {
    group: 'Reference',
    items: [
      { id: 'extension-permissions', label: 'Extension permissions' },
      { href: '/privacy/', label: 'Privacy policy' },
      { href: '/support/', label: 'FAQ' },
    ],
  },
]

export const DOC_ORDER = DOCS_NAV.flatMap((g) =>
  g.items.filter((i) => i.id).map((i) => ({ id: i.id as string, label: i.label, group: g.group })),
)
