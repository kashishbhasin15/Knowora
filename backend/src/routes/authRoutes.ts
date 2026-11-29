import { Router } from 'express'
import { signup, login, logout, me, forgotPassword } from '../controllers/authController.js'
import { requireAuth } from '../middleware/auth.js'
const router = Router()
router.post('/signup', signup)
router.post('/login', login)
router.post('/logout', requireAuth, logout)
router.post('/refresh', (_req, res) => res.status(501).json({ message: 'Refresh tokens are not enabled; sign in again when the access token expires.' }))
router.get('/me', requireAuth, me)
router.post('/forgot-password', forgotPassword)
export default router
