import type { Response } from 'express'
import fs from 'node:fs/promises'
import { Document } from '../models/Document.js'
import { extractDocumentText } from '../services/documentProcessor.js'
import type { AuthRequest } from '../middleware/auth.js'

export async function listDocuments(req: AuthRequest, res: Response) {
  const docs = await Document.find({ userId: req.userId }).sort({ createdAt: -1 })
  return res.json(docs.map(d => ({ id: String(d._id), name: d.name, size: d.size, status: d.status, createdAt: d.createdAt })))
}

export async function uploadDocument(req: AuthRequest, res: Response) {
  if (!req.file) return res.status(400).json({ message: 'Select a document to upload' })
  const doc = await Document.create({
    userId: req.userId, name: req.file.originalname, mimeType: req.file.mimetype,
    size: req.file.size, storagePath: req.file.path, status: 'processing',
  })
  try {
    const extractedText = await extractDocumentText(req.file.path, req.file.originalname)
    doc.extractedText = extractedText
    doc.status = extractedText ? 'ready' : 'failed'
    await doc.save()
    return res.status(201).json({ id: String(doc._id), name: doc.name, size: doc.size, status: doc.status })
  } catch (error) {
    doc.status = 'failed'
    await doc.save()
    return res.status(422).json({ message: error instanceof Error ? error.message : 'Could not process document' })
  }
}

export async function deleteDocument(req: AuthRequest, res: Response) {
  const doc = await Document.findOneAndDelete({ _id: req.params.id, userId: req.userId })
  if (!doc) return res.status(404).json({ message: 'Document not found' })
  await fs.unlink(doc.storagePath).catch(() => undefined)
  return res.json({ message: 'Document deleted' })
}
