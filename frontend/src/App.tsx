import { lazy, Suspense, type ReactNode } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Home from './pages/Home'
const AuthPage = lazy(() => import('./pages/AuthPage')), Chat = lazy(() => import('./pages/Chat')), Profile = lazy(() => import('./pages/Profile'))
const Splash = () => <div className="splash">Loading…</div>
function Protected({ children }: { children: ReactNode }) {
  const { user, loading, expired } = useAuth(), loc = useLocation()
  if (loading) return <Splash />
  return user ? children : <Navigate to="/login" replace state={{ from: loc.pathname, expired }} />
}
function GuestOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth(); if (loading) return <Splash />
  return user ? <Navigate to="/chat" replace /> : children
}
export default function App() {
  return <Suspense fallback={<Splash />}><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/signup" element={<GuestOnly><AuthPage mode="signup" /></GuestOnly>} />
    <Route path="/login" element={<GuestOnly><AuthPage mode="login" /></GuestOnly>} />
    <Route path="/chat" element={<Protected><Chat /></Protected>} />
    <Route path="/chat/:conversationId" element={<Protected><Chat /></Protected>} />
    <Route path="/profile" element={<Protected><Profile /></Protected>} />
    <Route path="*" element={<Navigate to="/" />} />
  </Routes></Suspense>
}
