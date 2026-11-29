import axios, { AxiosError } from 'axios'
import { API, endpoint, ConfigError } from '../../config/api'

const KEY = 'nq_token', RKEY = 'nq_refresh'
const store = () => (localStorage.getItem(KEY) ? localStorage : sessionStorage)
export const tokens = {
  get: () => localStorage.getItem(KEY) || sessionStorage.getItem(KEY),
  getRefresh: () => localStorage.getItem(RKEY) || sessionStorage.getItem(RKEY),
  set(access?: string, refresh?: string, remember = false) {
    const s = remember ? localStorage : sessionStorage
    this.clear(); if (access) s.setItem(KEY, access); if (refresh) s.setItem(RKEY, refresh)
  },
  update(access?: string, refresh?: string) { const s = store(); if (access) s.setItem(KEY, access); if (refresh) s.setItem(RKEY, refresh) },
  clear() { [localStorage, sessionStorage].forEach(s => { s.removeItem(KEY); s.removeItem(RKEY) }) },
}
export class ApiError extends Error {
  constructor(message: string, public status?: number, public kind: 'network' | 'timeout' | 'auth' | 'server' | 'client' | 'config' | 'cancelled' = 'client') { super(message) }
}
let onUnauthorized: () => void = () => {}
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn }

export const http = axios.create({ baseURL: API.baseUrl, timeout: API.timeout, withCredentials: API.authMode === 'cookie' })
http.interceptors.request.use(c => {
  const t = tokens.get(); if (API.authMode === 'bearer' && t) c.headers.Authorization = `Bearer ${t}`; return c
})
let refreshing: Promise<boolean> | null = null
async function tryRefresh(): Promise<boolean> {
  try {
    const url = endpoint('refresh')
    const r = await axios.post(API.baseUrl + url, API.authMode === 'bearer' ? { refreshToken: tokens.getRefresh() } : {}, { withCredentials: API.authMode === 'cookie' })
    if (API.authMode === 'bearer') tokens.update(r.data.accessToken, r.data.refreshToken)
    return true
  } catch { return false }
}
http.interceptors.response.use(r => r, async (err: AxiosError) => {
  const cfg: any = err.config
  if (err.response?.status === 401 && cfg && !cfg._retry && !String(cfg.url).includes('login')) {
    cfg._retry = true
    try { endpoint('refresh') } catch { onUnauthorized(); return Promise.reject(toApiError(err)) }
    refreshing ??= tryRefresh().finally(() => { refreshing = null })
    if (await refreshing) return http(cfg)
    onUnauthorized()
  }
  return Promise.reject(toApiError(err))
})
export function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e
  if (e instanceof ConfigError) return new ApiError(e.message, undefined, 'config')
  if (axios.isCancel(e)) return new ApiError('Request cancelled', undefined, 'cancelled')
  const err = e as AxiosError<any>
  if (err.code === 'ECONNABORTED') return new ApiError('The request timed out. Try again.', undefined, 'timeout')
  if (!err.response) return new ApiError('Cannot reach the server. Check your connection.', undefined, 'network')
  const s = err.response.status, d = err.response.data
  const msg = d?.message || d?.detail || d?.error || `Request failed (${s})`
  return new ApiError(typeof msg === 'string' ? msg : JSON.stringify(msg), s, s === 401 || s === 403 ? 'auth' : s >= 500 ? 'server' : 'client')
}
export async function call<T>(fn: () => Promise<{ data: T }>): Promise<T> {
  try { return (await fn()).data } catch (e) { throw toApiError(e) }
}
