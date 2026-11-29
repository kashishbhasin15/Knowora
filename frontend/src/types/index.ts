export interface User {
  id: string
  fullName: string
  email: string
  avatarUrl?: string
  createdAt?: string
  status?: string
}

export interface AuthResponse {
  user: User
  accessToken?: string
  refreshToken?: string
}

export interface Profile extends User {}

export interface Document {
  id: string
  name: string
  size?: number
  status?: string
}

export interface AnswerSpan {
  start: number
  end: number
}

export type AnswerOrigin =
  | 'nemo'
  | 'nemo_gemini'
  | 'gemini_fallback'
  | 'none'

export interface QuestionRequest {
  question: string
  context?: string
  documentId?: string
  conversationId?: string
}

export interface QuestionResponse {
  answer: string | null
  answered: boolean
  sourcePassage?: string
  span?: AnswerSpan
  confidence?: number
  status?: string

  answerOrigin?: AnswerOrigin
  originalAnswer?: string
  originalConfidence?: number
  enhanced?: boolean
  fallbackUsed?: boolean
  modelStatus?: string
}

export interface Message {
  id: string
  conversationId: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  result?: QuestionResponse
}

export interface Conversation {
  id: string
  title: string
  updatedAt: string
  createdAt?: string
}