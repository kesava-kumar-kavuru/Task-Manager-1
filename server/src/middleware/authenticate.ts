import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { jwtConfig } from '../config/jwt'

export interface AuthRequest extends Request {
  userId?: string
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.cookies.accessToken
    || req.headers.authorization?.split(' ')[1]

  if (!token) {
    return res.status(401).json({ message: 'Not authenticated' })
  }

  try {
    const payload = jwt.verify(token, jwtConfig.accessSecret) as { userId: string }
    req.userId = payload.userId
    next()
  } catch {
    return res.status(401).json({ message: 'Token invalid or expired' })
  }
}