import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { uploadDocument } from '../middleware/upload.js'
import { listDocuments, uploadDocument as createDocument, deleteDocument } from '../controllers/documentController.js'
const router = Router()
router.use(requireAuth)
router.get('/', listDocuments)
router.post('/', uploadDocument.single('file'), createDocument)
router.delete('/:id', deleteDocument)
export default router
