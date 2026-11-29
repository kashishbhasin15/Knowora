import type { Response } from 'express'
import { Conversation } from '../models/Conversation.js'
import { Message } from '../models/Message.js'
import type { AuthRequest } from '../middleware/auth.js'

export async function listConversations(req: AuthRequest, res: Response) {
  const filter: any = { userId: req.userId }
  if (req.query.q) filter.title = { $regex: String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }
  const rows = await Conversation.find(filter).sort({ updatedAt: -1 })
  return res.json(rows.map(c => ({ id: String(c._id), title: c.title, updatedAt: c.updatedAt })))
}
export async function createConversation(req: AuthRequest, res: Response) {
  const title = String(req.body?.title || 'New conversation').slice(0, 160)
  const c = await Conversation.create({ userId: req.userId, title })
  return res.status(201).json({ id: String(c._id), title: c.title, updatedAt: c.updatedAt })
}
export async function clearConversations(req: AuthRequest, res: Response) {
  const rows = await Conversation.find({ userId: req.userId }).select('_id')
  const ids = rows.map(x => x._id)
  await Message.deleteMany({ userId: req.userId, conversationId: { $in: ids } })
  await Conversation.deleteMany({ userId: req.userId })
  return res.json({ message: 'Conversations cleared' })
}
export async function renameConversation(req: AuthRequest, res: Response) {
  const c = await Conversation.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId },
    { title: String(req.body?.title || 'Untitled').slice(0, 160) },
    { new: true }
  )
  if (!c) return res.status(404).json({ message: 'Conversation not found' })
  return res.json({ id: String(c._id), title: c.title, updatedAt: c.updatedAt })
}
export async function deleteConversation(req: AuthRequest, res: Response) {
  const c = await Conversation.findOneAndDelete({ _id: req.params.id, userId: req.userId })
  if (!c) return res.status(404).json({ message: 'Conversation not found' })
  await Message.deleteMany({ conversationId: c._id, userId: req.userId })
  return res.json({ message: 'Conversation deleted' })
}
export async function listMessages(req: AuthRequest, res: Response) {
  const owns = await Conversation.exists({ _id: req.params.id, userId: req.userId })
  if (!owns) return res.status(404).json({ message: 'Conversation not found' })
  const rows = await Message.find({ conversationId: req.params.id, userId: req.userId }).sort({ createdAt: 1 })
  return res.json(rows.map(m => ({ id: String(m._id), conversationId: String(m.conversationId), role: m.role, content: m.content, result: m.result, createdAt: m.createdAt })))
}
export async function saveMessage(req: AuthRequest, res: Response) {
  const owns = await Conversation.exists({ _id: req.params.id, userId: req.userId })
  if (!owns) return res.status(404).json({ message: 'Conversation not found' })
  const { role, content, result } = req.body || {}
  if (!['user', 'assistant'].includes(role) || !String(content || '').trim())
    return res.status(400).json({ message: 'Valid role and message content are required' })
  const m = await Message.create({ userId: req.userId, conversationId: req.params.id, role, content: String(content), result })
  await Conversation.updateOne({ _id: req.params.id }, { updatedAt: new Date() })
  return res.status(201).json({ id: String(m._id), conversationId: String(m.conversationId), role: m.role, content: m.content, result: m.result, createdAt: m.createdAt })
}
