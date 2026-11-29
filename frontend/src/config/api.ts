const e = import.meta.env
export const API = {
  baseUrl: (e.VITE_API_BASE_URL as string) || '',
  authMode: ((e.VITE_AUTH_MODE as string) || 'bearer') as 'bearer' | 'cookie',
  timeout: Number(e.VITE_REQUEST_TIMEOUT_MS) || 60000,
  maxUploadMb: Number(e.VITE_MAX_UPLOAD_MB) || 20,
}
const EP: Record<string, string | undefined> = {
  signup: e.VITE_EP_SIGNUP, login: e.VITE_EP_LOGIN, logout: e.VITE_EP_LOGOUT, refresh: e.VITE_EP_REFRESH,
  me: e.VITE_EP_ME, forgot: e.VITE_EP_FORGOT_PASSWORD, conversations: e.VITE_EP_CONVERSATIONS,
  conversation: e.VITE_EP_CONVERSATION, messages: e.VITE_EP_MESSAGES, documents: e.VITE_EP_DOCUMENTS,
  ask: e.VITE_EP_ASK, profile: e.VITE_EP_PROFILE, changePassword: e.VITE_EP_CHANGE_PASSWORD,
  deleteAccount: e.VITE_EP_DELETE_ACCOUNT,
}
export class ConfigError extends Error {}
export function endpoint(name: string, id?: string): string {
  const p = EP[name]
  if (!API.baseUrl || !p) throw new ConfigError(`Backend not configured: set VITE_API_BASE_URL and the endpoint for "${name}" in .env`)
  return id ? p.replace(':id', encodeURIComponent(id)) : p
}
