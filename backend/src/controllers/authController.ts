import type { Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt, { type SignOptions } from 'jsonwebtoken'
import { User } from '../models/User.js'
import type { AuthRequest } from '../middleware/auth.js'

// Return public user information
const publicUser = (user: any) => ({
  id: String(user._id),
  fullName: user.fullName,
  email: user.email,
  avatarUrl: user.avatarUrl || '',
  createdAt: user.createdAt,
})

// Generate JWT access token
function signToken(userId: string): string {
  const secret = process.env.JWT_SECRET

  if (!secret) {
    throw new Error('JWT_SECRET is not configured')
  }

  const expiresIn = (
    process.env.JWT_EXPIRES_IN || '7d'
  ) as SignOptions['expiresIn']

  const options: SignOptions = {
    subject: userId,
    expiresIn,
  }

  return jwt.sign({}, secret, options)
}

// Register new user
export async function signup(req: Request, res: Response) {
  const { fullName, email, password } = req.body || {}

  if (
    !fullName?.trim() ||
    !email?.trim() ||
    typeof password !== 'string' ||
    password.length < 8
  ) {
    return res.status(400).json({
      message:
        'Name, valid email and password (minimum 8 characters) are required',
    })
  }

  const normalized = String(email).toLowerCase().trim()

  if (await User.exists({ email: normalized })) {
    return res.status(409).json({
      message: 'Email is already registered',
    })
  }

  const user = await User.create({
    fullName: fullName.trim(),
    email: normalized,
    passwordHash: await bcrypt.hash(password, 12),
  })

  return res.status(201).json({
    user: publicUser(user),
    accessToken: signToken(String(user._id)),
  })
}

// Login existing user
export async function login(req: Request, res: Response) {
  const { email, password } = req.body || {}

  const user = await User.findOne({
    email: String(email || '').toLowerCase().trim(),
  })

  if (
    !user ||
    !(await bcrypt.compare(
      String(password || ''),
      user.passwordHash
    ))
  ) {
    return res.status(401).json({
      message: 'Invalid email or password',
    })
  }

  return res.json({
    user: publicUser(user),
    accessToken: signToken(String(user._id)),
  })
}

// Get authenticated user
export async function me(req: AuthRequest, res: Response) {
  const user = await User.findById(req.userId)

  if (!user) {
    return res.status(404).json({
      message: 'User not found',
    })
  }

  return res.json(publicUser(user))
}

// Forgot password
export async function forgotPassword(
  _req: Request,
  res: Response
) {
  return res.json({
    message:
      'If the account exists, password reset instructions will be sent when email delivery is configured.',
  })
}

// Logout user
export async function logout(
  _req: Request,
  res: Response
) {
  return res.json({
    message: 'Logged out. Remove the bearer token on the client.',
  })
}