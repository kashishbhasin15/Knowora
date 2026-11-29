import { http, call, tokens } from './apiClient'
import { endpoint } from '../../config/api'
import { API } from '../../config/api'
import type { AuthResponse, User } from '../../types'
const finish = (r: AuthResponse, remember: boolean) => { if (API.authMode === 'bearer') tokens.set(r.accessToken, r.refreshToken, remember); return r.user }
export const authService = {
  async signup(b: { fullName: string; email: string; password: string }) { const r = await call<AuthResponse>(() => http.post(endpoint('signup'), b)); return finish(r, false) },
  async login(b: { email: string; password: string }, remember: boolean) { const r = await call<AuthResponse>(() => http.post(endpoint('login'), b)); return finish(r, remember) },
  async logout() { try { await call(() => http.post(endpoint('logout'))) } finally { tokens.clear() } },
  me: () => call<User>(() => http.get(endpoint('me'))),
  forgotPassword: (email: string) => call(() => http.post(endpoint('forgot'), { email })),
}
