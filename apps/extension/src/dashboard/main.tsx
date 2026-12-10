import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/jetbrains-mono'
import './dashboard.css'
import App from '@inboxbeacon/dashboard/app'
import { createClient } from '../api'
import { defaultNotifier } from '../notification-check'
import { defaultArea, type Area } from '../storage'
import { liveSource } from './source'

const inExtension = typeof chrome !== 'undefined' && !!chrome.storage?.onChanged

async function start() {
  let area: Area = defaultArea()
  // Development only: `?demo` fills an in-memory store, as in the popup.
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('demo')) {
    area = (await import('../dev/demo')).demoArea(Date.now())
  }
  const source = liveSource(area, {
    clientFor: createClient,
    notifier: defaultNotifier(),
    openTab: (url) => (inExtension ? void chrome.tabs.create({ url }) : void window.open(url, '_blank', 'noopener')),
    // The background writes new events and notices; show them as they arrive.
    watch: inExtension
      ? (onChange) => {
          const listener = (_: unknown, areaName: string) => areaName === 'local' && onChange()
          chrome.storage.onChanged.addListener(listener)
          return () => chrome.storage.onChanged.removeListener(listener)
        }
      : undefined,
  })
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App source={source} router="hash" />
    </StrictMode>,
  )
}

void start()
