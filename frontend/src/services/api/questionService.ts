import { http, call } from './apiClient'
import { endpoint } from '../../config/api'

import type {
  QuestionRequest,
  QuestionResponse
} from '../../types'

export const questionService = {

  ask: (
    body: QuestionRequest,
    signal?: AbortSignal
  ) =>
    call<QuestionResponse>(() =>
      http.post(
        endpoint('ask'),
        body,
        { signal }
      )
    ),

}