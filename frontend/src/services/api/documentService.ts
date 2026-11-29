import { http, call, ApiError } from './apiClient'
import { endpoint, API } from '../../config/api'
import type { Document } from '../../types'
const OK = ['pdf', 'docx', 'txt']
export function validateFile(f: File) {
  const ext = f.name.split('.').pop()?.toLowerCase() || ''
  if (!OK.includes(ext)) throw new ApiError('Only PDF, DOCX and TXT files are supported.')
  if (f.size > API.maxUploadMb * 1048576) throw new ApiError(`File exceeds ${API.maxUploadMb} MB.`)
}
export const documentService = {
  list: () => call<Document[]>(() => http.get(endpoint('documents'))),
  upload(file: File, onProgress: (pct: number) => void, signal?: AbortSignal) {
    validateFile(file); const fd = new FormData(); fd.append('file', file)
    return call<Document>(() => http.post(endpoint('documents'), fd, { signal, timeout: 0,
      onUploadProgress: e => e.total && onProgress(Math.round((e.loaded / e.total) * 100)) }))
  },
  remove: (id: string) => call(() => http.delete(endpoint('documents') + '/' + encodeURIComponent(id))),
}
