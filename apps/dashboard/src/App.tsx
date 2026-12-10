import { BrowserRouter, HashRouter, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import Dashboard from './pages/Dashboard'
import EmailDetail from './pages/EmailDetail'
import History from './pages/History'
import NotBuilt from './pages/NotBuilt'
import Notifications from './pages/Notifications'
import Settings from './pages/Settings'
import type { DataSource } from './state/source'
import { StoreProvider } from './state/store'

/**
 * The dashboard. Without a source it shows generated demo data. Hash routing
 * is for pages served from a fixed file, such as an extension page.
 */
export default function App({ source, router = 'browser' }: { source?: DataSource; router?: 'browser' | 'hash' }) {
  const Router = router === 'hash' ? HashRouter : BrowserRouter
  return (
    <StoreProvider source={source}>
      <Router>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="history" element={<History />} />
            <Route path="history/:id" element={<EmailDetail />} />
            <Route path="settings" element={<Settings />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="extension" element={<NotBuilt screen="The extension popup preview" />} />
            <Route path="*" element={<NotBuilt screen="This page" />} />
          </Route>
        </Routes>
      </Router>
    </StoreProvider>
  )
}
