import multer from 'multer'
import path from 'node:path'
import fs from 'node:fs'

const uploadDir = path.resolve(process.env.UPLOAD_DIR || 'uploads')
fs.mkdirSync(uploadDir, { recursive: true })

const maxMb = Number(process.env.MAX_FILE_SIZE_MB || 20)
const allowed = new Set(['.pdf', '.docx', '.txt'])

export const uploadDocument = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
      const safeName = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_')
      cb(null, `${Date.now()}-${safeName}`)
    },
  }),
  limits: { fileSize: maxMb * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    if (!allowed.has(ext)) return cb(new Error('Only PDF, DOCX and TXT files are supported'))
    cb(null, true)
  },
})
