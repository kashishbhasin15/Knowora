import { http, call } from './apiClient'
import { endpoint } from '../../config/api'
import type { Profile } from '../../types'
export const profileService = {
  get: () => call<Profile>(() => http.get(endpoint('profile'))),
  update: (b: Partial<Pick<Profile, 'fullName' | 'email' | 'avatarUrl'>>) => call<Profile>(() => http.patch(endpoint('profile'), b)),
  changePassword: (b: { currentPassword: string; newPassword: string }) => call(() => http.post(endpoint('changePassword'), b)),
  deleteAccount: () => call(() => http.delete(endpoint('deleteAccount'))),
}
