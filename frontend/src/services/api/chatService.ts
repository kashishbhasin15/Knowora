import { http, call } from './apiClient'
import { endpoint } from '../../config/api'

import type {
  Conversation,
  Message
} from '../../types'

export const chatService = {

  list: (q?: string, signal?: AbortSignal) =>
    call<Conversation[]>(() =>
      http.get(endpoint('conversations'), {
        params: q ? { q } : undefined,
        signal
      })
    ),

  create: (title?: string) =>
    call<Conversation>(() =>
      http.post(endpoint('conversations'), {
        title
      })
    ),

  messages: (id: string) =>
    call<Message[]>(() =>
      http.get(endpoint('messages', id))
    ),

  saveMessage: (
    id: string,
    message: Pick<
      Message,
      'role' | 'content' | 'result'
    >
  ) =>
    call<Message>(() =>
      http.post(
        endpoint('messages', id),
        message
      )
    ),

  rename: (id: string, title: string) =>
    call<Conversation>(() =>
      http.patch(
        endpoint('conversation', id),
        { title }
      )
    ),

  remove: (id: string) =>
    call(() =>
      http.delete(endpoint('conversation', id))
    ),

  clearAll: () =>
    call(() =>
      http.delete(endpoint('conversations'))
    ),

}