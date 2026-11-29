import type { Response } from 'express'
import bcrypt from 'bcryptjs'
import { User } from '../models/User.js'
import { Message } from '../models/Message.js'
import { Conversation } from '../models/Conversation.js'
import { Document } from '../models/Document.js'
import type { AuthRequest } from '../middleware/auth.js'

export async function getProfile(req: AuthRequest, res: Response) {
  const user = await User.findById(req.userId)
  if (!user) return res.status(404).json({ message: 'User not found' })
  return res.json({ id: String(user._id), fullName: user.fullName, email: user.email, avatarUrl: user.avatarUrl, createdAt: user.createdAt })
}
export async function updateProfile(req: AuthRequest, res: Response) {
  const updates: any = {}
  if (typeof req.body?.fullName === 'string') updates.fullName = req.body.fullName.trim()
  if (typeof req.body?.avatarUrl === 'string') updates.avatarUrl = req.body.avatarUrl
  if (typeof req.body?.email === 'string') {
    const email = req.body.email.toLowerCase().trim()
    if (await User.exists({ email, _id: { $ne: req.userId } })) return res.status(409).json({ message: 'Email already in use' })
    updates.email = email
  }
  const user = await User.findByIdAndUpdate(req.userId, updates, { new: true, runValidators: true })
  if (!user) return res.status(404).json({ message: 'User not found' })
  return res.json({ id: String(user._id), fullName: user.fullName, email: user.email, avatarUrl: user.avatarUrl, createdAt: user.createdAt })
}
export async function changePassword(req: AuthRequest, res: Response) {
  const { currentPassword, newPassword } = req.body || {}
  if (typeof newPassword !== 'string' || newPassword.length < 8) return res.status(400).json({ message: 'New password must be at least 8 characters' })
  const user = await User.findById(req.userId)
  if (!user || !(await bcrypt.compare(String(currentPassword || ''), user.passwordHash)))
    return res.status(400).json({ message: 'Current password is incorrect' })
  user.passwordHash = await bcrypt.hash(newPassword, 12)
  await user.save()
  return res.json({ message: 'Password updated' })
}
export async function deleteAccount(req: AuthRequest, res: Response) {
  const docs = await Document.find({ userId: req.userId })
  const fs = await import('node:fs/promises')
  await Promise.all(docs.map(d => fs.unlink(d.storagePath).catch(() => undefined)))
  const conversations = await Conversation.find({ userId: req.userId }).select('_id')
  await Message.deleteMany({ userId: req.userId })
  await Conversation.deleteMany({ userId: req.userId })
  await Document.deleteMany({ userId: req.userId })
  await User.findByIdAndDelete(req.userId)
  return res.json({ message: 'Account deleted' })
}
