import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { askQuestion } from '../controllers/questionController.js'
const router = Router()
router.post('/', requireAuth, askQuestion)
export default router
