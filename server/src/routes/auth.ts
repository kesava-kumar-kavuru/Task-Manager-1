import { Router } from 'express'
import { register, login, logout, me, refresh } from '../controllers/authController'
import { authenticate } from '../middleware/authenticate'
import { authLimiter } from '../middleware/rateLimiter'

export const authRouter = Router()

authRouter.post('/register', authLimiter, register)
authRouter.post('/login',    authLimiter, login)
authRouter.post('/logout',   logout)
authRouter.post('/refresh',  refresh)
authRouter.get('/me',        authenticate, me)