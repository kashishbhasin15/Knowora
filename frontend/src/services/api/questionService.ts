import { http, call } from './apiClient'
import { endpoint } from '../../config/api'
import type { QuestionRequest, QuestionResponse } from '../../types'
export const questionService = {
  ask: (b: QuestionRequest, signal?: AbortSignal) => call<QuestionResponse>(() => http.post(endpoint('ask'), b, { signal })),
}
