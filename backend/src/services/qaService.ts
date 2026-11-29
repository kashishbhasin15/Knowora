import {
  answerWithGemini,
  isGeminiEnabled
} from './geminiService.js'

export type AnswerOrigin =
  | 'nemo'
  | 'nemo_gemini'
  | 'gemini_fallback'
  | 'none'

export interface QAResult {
  answered: boolean
  answer: string | null
  sourcePassage?: string
  confidence?: number
  status: string

  answerOrigin?: AnswerOrigin
  originalAnswer?: string
  originalConfidence?: number
  enhanced?: boolean
  fallbackUsed?: boolean
  modelStatus?: string
}

interface NeMoResponse {
  success?: boolean
  question?: string
  answer?: string | null
  sourcePassage?: string
  confidence?: number
  error?: string
  message?: string
}

function isMissingAnswer(answer: string): boolean {

  const normalized = answer
    .toLowerCase()
    .trim()
    .replace(/[.!]+$/, '')

  return [
    '',
    'no answer',
    'no answer found',
    'no answer available',
    'answer not found',
    'unanswerable',
    '[cls]',
    '[sep]',
    'null',
    'none'
  ].includes(normalized)
}

function getSourcePassage(
  answer: string,
  context: string
): string | undefined {

  const answerIndex = context
    .toLowerCase()
    .indexOf(answer.toLowerCase())

  if (answerIndex < 0) {
    return undefined
  }

  return context.slice(
    Math.max(0, answerIndex - 250),
    Math.min(
      context.length,
      answerIndex + answer.length + 250
    )
  ).trim()
}

export async function answerWithNeMo(
  question: string,
  context: string
): Promise<QAResult> {

  const endpoint =
    process.env.NEMO_QA_URL?.trim()

  if (!endpoint) {
    return {
      answered: false,
      answer: null,
      status: 'qa_model_not_configured',
      answerOrigin: 'none'
    }
  }

  if (!question.trim() || !context.trim()) {
    return {
      answered: false,
      answer: null,
      status: 'invalid_question_or_context',
      answerOrigin: 'none'
    }
  }

  const baseUrl = endpoint.replace(/\/+$/, '')

  const predictUrl = baseUrl.endsWith('/predict')
    ? baseUrl
    : `${baseUrl}/predict`

  const configuredTimeout = Number(
    process.env.NEMO_TIMEOUT_MS || 60000
  )

  const timeoutMs =
    Number.isFinite(configuredTimeout) &&
    configuredTimeout > 0
      ? configuredTimeout
      : 60000

  try {

    console.log(
      '[NeMo QA] Sending prediction request'
    )

    const response = await fetch(predictUrl, {

      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': process.env.ML_API_KEY || ''
      },

      body: JSON.stringify({
        question,
        context
      }),

      signal: AbortSignal.timeout(timeoutMs)
    })

    if (!response.ok) {

      console.error(
        '[NeMo QA] API error:',
        response.status
      )

      return {
        answered: false,
        answer: null,
        status: 'qa_service_error',
        answerOrigin: 'none'
      }
    }

    const data =
      await response.json() as NeMoResponse

    if (data.success === false) {

      return {
        answered: false,
        answer: null,
        status: 'qa_prediction_failed',
        answerOrigin: 'none'
      }
    }

    const answer =
      typeof data.answer === 'string'
        ? data.answer.trim()
        : ''

    // Handle empty answers and explicit no-answer
    // responses returned by the ONNX model.

    if (isMissingAnswer(answer)) {

      return {
        answered: false,
        answer: null,
        status: 'no_answer_found',
        answerOrigin: 'none'
      }
    }

    const sourcePassage =
      getSourcePassage(answer, context)

    // Extractive QA answers should exist in the
    // original document.

    if (!sourcePassage) {

      return {
        answered: false,
        answer: null,
        status: 'unsupported_model_answer',
        answerOrigin: 'none'
      }
    }

    const confidence =
      typeof data.confidence === 'number' &&
      Number.isFinite(data.confidence)
        ? data.confidence
        : undefined

    console.log(
      '[NeMo QA] Prediction successful'
    )

    return {
      answered: true,
      answer,
      sourcePassage,
      confidence,
      status: 'answered',
      answerOrigin: 'nemo',
      enhanced: false,
      fallbackUsed: false
    }

  } catch (error) {

    console.error(
      '[NeMo QA] Connection failed:',
      error instanceof Error
        ? error.name
        : 'Unknown error'
    )

    const isTimeout =
      error instanceof Error &&
      (
        error.name === 'TimeoutError' ||
        error.name === 'AbortError'
      )

    return {
      answered: false,
      answer: null,

      status: isTimeout
        ? 'qa_service_timeout'
        : 'qa_service_unavailable',

      answerOrigin: 'none'
    }
  }
}


// ===========================================
// HYBRID QUESTION ANSWERING PIPELINE
// ===========================================

export async function answerWithHybridQA(
  question: string,
  context: string
): Promise<QAResult> {

  if (!question.trim() || !context.trim()) {

    return {
      answered: false,
      answer: null,
      status: 'invalid_question_or_context',
      answerOrigin: 'none'
    }
  }

  // STEP 1: Always call the trained ML model first.

  const modelResult = await answerWithNeMo(
    question,
    context
  )

  // Gemini is optional and requires permission
  // to process the supplied document externally.

const geminiAvailable = isGeminiEnabled()

  const rephraseEnabled =
    process.env.GEMINI_REPHRASE_ENABLED === 'true'

  const fallbackEnabled =
    process.env.GEMINI_FALLBACK_ENABLED === 'true'


  // =========================================
  // CASE 1: ML MODEL RETURNS A VALID ANSWER
  // =========================================

  if (
    modelResult.answered &&
    modelResult.answer
  ) {

    if (!geminiAvailable || !rephraseEnabled) {
      return modelResult
    }

    console.log(
      '[Hybrid QA] Enhancing extracted answer'
    )

    const enhancedResult = await answerWithGemini({

      question,

      // Send only the supporting passage for
      // rephrasing, reducing external data exposure.

      context:
        modelResult.sourcePassage ||
        modelResult.answer,

      originalAnswer: modelResult.answer,

      mode: 'rephrase'
    })

    if (
      enhancedResult.answered &&
      enhancedResult.answer
    ) {

      return {
        answered: true,

        answer: enhancedResult.answer,

        sourcePassage:
          enhancedResult.sourcePassage ||
          modelResult.sourcePassage,

        status: 'answered',

        answerOrigin: 'nemo_gemini',

        originalAnswer: modelResult.answer,

        originalConfidence: modelResult.confidence,

        enhanced: true,

        fallbackUsed: false,

        modelStatus: modelResult.status
      }
    }

    // If Gemini fails, retain the original answer.

    console.log(
      '[Hybrid QA] Returning original model answer'
    )

    return modelResult
  }


  // =========================================
  // CASE 2: ML MODEL FAILS OR FINDS NO ANSWER
  // =========================================

  if (!geminiAvailable || !fallbackEnabled) {
    return modelResult
  }

  console.log(
    '[Hybrid QA] Activating fallback:',
    modelResult.status
  )

  const fallbackResult = await answerWithGemini({

    question,
    context,

    mode: 'fallback'
  })

  if (
    fallbackResult.answered &&
    fallbackResult.answer
  ) {

    return {
      answered: true,

      answer: fallbackResult.answer,

      sourcePassage: fallbackResult.sourcePassage,

      status: 'answered',

      answerOrigin: 'gemini_fallback',

      enhanced: false,

      fallbackUsed: true,

      modelStatus: modelResult.status
    }
  }


  // =========================================
  // CASE 3: NO SUPPORTED ANSWER AVAILABLE
  // =========================================

  return {
    ...modelResult,
    fallbackUsed: true,
    modelStatus: modelResult.status
  }
}