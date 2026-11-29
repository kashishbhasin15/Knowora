import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { listConversations, createConversation, clearConversations, renameConversation, deleteConversation, listMessages, saveMessage } from '../controllers/chatController.js'
const router = Router()
router.use(requireAuth)
router.get('/conversations', listConversations)
router.post('/conversations', createConversation)
router.delete('/conversations', clearConversations)
router.patch('/conversations/:id', renameConversation)
router.delete('/conversations/:id', deleteConversation)
router.get('/conversations/:id/messages', listMessages)
router.post('/conversations/:id/messages', saveMessage)
export default router
