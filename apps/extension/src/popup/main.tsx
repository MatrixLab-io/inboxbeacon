import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/jetbrains-mono'
import '../index.css'
import { defaultArea, type Area } from '../storage'
import { Popup } from './Popup'

// Follow the system colour scheme, as the dashboard does by default.
const dark = matchMedia('(prefers-color-scheme: dark)')
const applyTheme = () => document.documentElement.classList.toggle('dark', dark.matches)
applyTheme()
dark.addEventListener('change', applyTheme)

async function start() {
  let area: Area = defaultArea()
  // Development only: `?demo` fills an in-memory store so the connected popup can be previewed.
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('demo')) {
    area = (await import('../dev/demo')).demoArea(Date.now())
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Popup area={area} />
    </StrictMode>,
  )
}

void start()
