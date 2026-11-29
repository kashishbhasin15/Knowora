import type { Response } from 'express'

import { Document } from '../models/Document.js'

import {
  answerWithHybridQA
} from '../services/qaService.js'

import type {
  AuthRequest
} from '../middleware/auth.js'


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

    if (question.length > 2000) {

      return res.status(400).json({
        message: 'Question is too long'
      })
    }

    let context = ''


    // =======================================
    // CASE 1: SELECTED UPLOADED DOCUMENT
    // =======================================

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

      context = String(
        doc.extractedText || ''
      ).trim()

      console.log(
        '[QA] Using selected document'
      )
    }


    // =======================================
    // CASE 2: PASTED TEXT
    // =======================================

    else if (pastedContext) {

      context = pastedContext

      console.log(
        '[QA] Using pasted context'
      )
    }


    // =======================================
    // CASE 3: AVAILABLE UPLOADED DOCUMENTS
    // =======================================

    else {

      const docs = await Document.find({

        userId: req.userId,

        status: 'ready'
      })
        .sort({ createdAt: -1 })
        .limit(20)

      context = docs
        .map(doc =>
          String(
            doc.extractedText || ''
          ).trim()
        )
        .filter(Boolean)
        .join('\n\n')
    }


    // Limit context size for model processing.

    context = context.slice(0, 100000)

    console.log(
      '[QA] Context length:',
      context.length
    )

    if (!context.trim()) {

      return res.json({
        answered: false,
        answer: null,
        status: 'no_documents_available'
      })
    }


    // =======================================
    // HYBRID QUESTION ANSWERING
    // =======================================

    const result = await answerWithHybridQA(
      question,
      context
    )

    console.log(
      '[QA] Status:',
      result.status
    )

    console.log(
      '[QA] Answer origin:',
      result.answerOrigin
    )

    console.log(
      '[QA] Enhanced:',
      result.enhanced || false
    )

    console.log(
      '[QA] Fallback used:',
      result.fallbackUsed || false
    )

    return res.json(result)

  } catch (error) {

    console.error(
      '[QA] Question processing failed:',
      error instanceof Error
        ? error.name
        : 'Unknown error'
    )

    return res.status(500).json({

      answered: false,

      answer: null,

      status: 'question_processing_failed',

      message: 'Unable to process your question'
    })
  }
}