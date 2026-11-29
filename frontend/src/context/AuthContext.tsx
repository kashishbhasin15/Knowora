import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react'
import type { User } from '../types'
import { authService } from '../services/api/authService'
import { setUnauthorizedHandler, tokens } from '../services/api/apiClient'
interface Ctx { user: User | null; loading: boolean; expired: boolean; setUser: (u: User | null) => void; logout: () => Promise<void> }
const C = createContext<Ctx>(null as any)
export const useAuth = () => useContext(C)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null), [loading, setLoading] = useState(true), [expired, setExpired] = useState(false)
  useEffect(() => {
    setUnauthorizedHandler(() => { tokens.clear(); setUser(u => { if (u) setExpired(true); return null }) })
    authService.me().then(setUser).catch(() => setUser(null)).finally(() => setLoading(false))
  }, [])
  const logout = useCallback(async () => { try { await authService.logout() } catch {} setUser(null) }, [])
  return <C.Provider value={{ user, loading, expired, setUser: u => { setExpired(false); setUser(u) }, logout }}>{children}</C.Provider>
}
