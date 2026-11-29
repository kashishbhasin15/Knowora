import type { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

export interface AuthRequest extends Request { userId?: string }

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return res.status(401).json({ message: 'Authentication required' })

  try {
    const secret = process.env.JWT_SECRET
    if (!secret) throw new Error('JWT_SECRET is not configured')
    const payload = jwt.verify(token, secret) as jwt.JwtPayload
    if (!payload.sub) return res.status(401).json({ message: 'Invalid token' })
    req.userId = String(payload.sub)
    next()
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }
}
