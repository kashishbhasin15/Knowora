import type { Response } from 'express'
import { Document } from '../models/Document.js'
import { answerWithNeMo } from '../services/qaService.js'
import type { AuthRequest } from '../middleware/auth.js'

export async function askQuestion(
  req: AuthRequest,
  res: Response
) {
  try {
    const question = String(
      req.body?.question || ''
    ).trim()

    const pastedContext = String(
      req.body?.context || ''
    ).trim()

    const documentId = req.body?.documentId

    if (!question) {
      return res.status(400).json({
        message: 'Question is required'
      })
    }

    let context = ''

    console.log('[QA] Question received:', question)
    console.log('[QA] Document ID:', documentId || 'None')

    // Selected uploaded document
    if (documentId) {
      const doc = await Document.findOne({
        _id: documentId,
        userId: req.userId,
        status: 'ready'
      })

      if (!doc) {
        return res.json({
          answered: false,
          answer: null,
          status: 'document_not_found'
        })
      }

      context = String(doc.extractedText || '').trim()

      console.log('[QA] Document:', doc.name)
    }

    // Pasted text
    else if (pastedContext) {
      context = pastedContext

      console.log('[QA] Using pasted context')
    }

    // Available uploaded documents
    else {
      const docs = await Document.find({
        userId: req.userId,
        status: 'ready'
      })
        .sort({ createdAt: -1 })
        .limit(20)

      context = docs
        .map(doc => String(doc.extractedText || '').trim())
        .filter(Boolean)
        .join('\n\n')
    }

    context = context.slice(0, 100000)

    console.log('[QA] Context length:', context.length)

    if (!context.trim()) {
      return res.json({
        answered: false,
        answer: null,
        status: 'no_documents_available'
      })
    }

    console.log('[QA] Calling NeMo model...')

    const result = await answerWithNeMo(
      question,
      context
    )

    console.log('[QA] Model status:', result.status)
    console.log('[QA] Model answered:', result.answered)

    return res.json(result)

  } catch (error) {
    console.error('[QA] Error:', error)

    return res.status(500).json({
      answered: false,
      answer: null,
      status: 'question_processing_failed',
      message: 'Unable to process your question'
    })
  }
}