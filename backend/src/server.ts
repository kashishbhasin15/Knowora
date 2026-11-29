import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import path from 'node:path'
import fs from 'node:fs'
import { connectDatabase } from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import documentRoutes from './routes/documentRoutes.js'
import chatRoutes from './routes/chatRoutes.js'
import questionRoutes from './routes/questionRoutes.js'
import profileRoutes from './routes/profileRoutes.js'

const app = express()
const port = Number(process.env.PORT || 5000)
const uploadPath = path.resolve(process.env.UPLOAD_DIR || 'uploads')
fs.mkdirSync(uploadPath, { recursive: true })

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: false,
}))
app.use(express.json({ limit: '2mb' }))
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'KNOWORA API' }))
app.use('/api/auth', authRoutes)
app.use('/api/documents', documentRoutes)
app.use('/api', chatRoutes)
app.use('/api/ask', questionRoutes)
app.use('/api/profile', profileRoutes)

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err)
  const status = err.status || (err.name === 'MulterError' ? 400 : 500)
  res.status(status).json({ message: err.message || 'Internal server error' })
})

const start = async () => {
  await connectDatabase(process.env.MONGO_URI || '')
  app.listen(port, () => console.log(`KNOWORA API listening at http://localhost:${port}`))
}
start().catch(error => {
  console.error('Backend startup failed:', error)
  process.exit(1)
})
