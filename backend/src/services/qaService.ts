export interface QAResult {
  answered: boolean
  answer: string | null
  sourcePassage?: string
  confidence?: number
  status: string
}

interface NeMoResponse {
  success?: boolean
  question?: string
  answer?: string | null
  sourcePassage?: string
  confidence?: number
  error?: string
}

export async function answerWithNeMo(
  question: string,
  context: string
): Promise<QAResult> {

  const endpoint = process.env.NEMO_QA_URL?.trim()

  if (!endpoint) {
    return {
      answered: false,
      answer: null,
      status: 'qa_model_not_configured',
    }
  }

  if (!question.trim() || !context.trim()) {
    return {
      answered: false,
      answer: null,
      status: 'invalid_question_or_context',
    }
  }

  const baseUrl = endpoint.replace(/\/+$/, '')

  const predictUrl = baseUrl.endsWith('/predict')
    ? baseUrl
    : `${baseUrl}/predict`

  try {
    console.log('[NeMo QA] Sending prediction request')
    console.log('[NeMo QA] Endpoint:', predictUrl)

    const response = await fetch(predictUrl, {
      method: 'POST',
      headers: {
         "Content-Type": "application/json",
         "X-API-Key": process.env.ML_API_KEY || ""
      },
      body: JSON.stringify({
        question,
        context,
      }),
      signal: AbortSignal.timeout(120000),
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
      }
    }

    const data = await response.json() as NeMoResponse

    if (data.success === false) {
      console.error('[NeMo QA]', data.error)

      return {
        answered: false,
        answer: null,
        status: 'qa_prediction_failed',
      }
    }

    const answer =
      typeof data.answer === 'string'
        ? data.answer.trim()
        : ''

    if (!answer) {
      return {
        answered: false,
        answer: null,
        status: 'no_answer_found',
      }
    }

    // Extract surrounding text from the original context.
    const answerIndex = context
      .toLowerCase()
      .indexOf(answer.toLowerCase())

    const sourcePassage =
      data.sourcePassage ||
      (
        answerIndex >= 0
          ? context.slice(
              Math.max(0, answerIndex - 250),
              Math.min(
                context.length,
                answerIndex + answer.length + 250
              )
            ).trim()
          : undefined
      )

    console.log('[NeMo QA] Prediction successful')
    console.log('[NeMo QA] Confidence:', data.confidence)

    return {
      answered: true,
      answer,
      sourcePassage,
      confidence: data.confidence,
      status: 'answered',
    }

  } catch (error) {

    console.error('[NeMo QA] Connection failed:', error)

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
    }
  }
}