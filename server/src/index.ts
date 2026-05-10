import 'dotenv/config'
import express from 'express'
import { createServer } from 'http'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import helmet from 'helmet'
import { connectDB } from './config/database'
import { errorHandler } from './middleware/errorHandler'
import { rateLimiter } from './middleware/rateLimiter'
import { authRouter } from './routes/auth'
import { tasksRouter } from './routes/tasks'
import { aiRouter } from './routes/ai'

const app = express()
const httpServer = createServer(app)

// Middleware
app.use(helmet())
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json())
app.use(cookieParser())
app.use(rateLimiter)

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'TaskFlow server running' })
})
app.use('/api/auth', authRouter)
app.use('/api/tasks', tasksRouter)
app.use('/api/ai', aiRouter)
// Error handler (must be last)
app.use(errorHandler)

const PORT = process.env.PORT || 3001

connectDB().then(() => {
  httpServer.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`)
  })
})