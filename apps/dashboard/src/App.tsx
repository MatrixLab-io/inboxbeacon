import { BrowserRouter, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import Dashboard from './pages/Dashboard'
import EmailDetail from './pages/EmailDetail'
import History from './pages/History'
import NotBuilt from './pages/NotBuilt'
import Notifications from './pages/Notifications'
import Settings from './pages/Settings'
import { StoreProvider } from './state/store'

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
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
      </BrowserRouter>
    </StoreProvider>
  )
}
