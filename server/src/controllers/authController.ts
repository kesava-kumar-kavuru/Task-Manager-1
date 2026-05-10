import { Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { User } from '../models/User'
import { jwtConfig } from '../config/jwt'
import type { AuthRequest } from '../middleware/authenticate'

const registerSchema = z.object({
  name:     z.string().min(2).max(100),
  email:    z.string().email(),
  password: z.string().min(8),
})

const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
})

function signTokens(userId: string) {
  const accessToken = jwt.sign(
    { userId },
    jwtConfig.accessSecret,
    { expiresIn: '15m' }
  )
  const refreshToken = jwt.sign(
    { userId },
    jwtConfig.refreshSecret,
    { expiresIn: '7d' }
  )
  return { accessToken, refreshToken }
}

function setCookies(res: Response, accessToken: string, refreshToken: string) {
  const isProd = process.env.NODE_ENV === 'production'

  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 15 * 60 * 1000,
  })

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/auth/refresh',
  })
}

export async function register(req: Request, res: Response) {
  const result = registerSchema.safeParse(req.body)
  if (!result.success) {
    return res.status(400).json({ errors: result.error.flatten() })
  }

  const { name, email, password } = result.data

  const existing = await User.findOne({ email })
  if (existing) {
    return res.status(409).json({ message: 'Email already in use' })
  }

  const user = await User.create({ name, email, password })
  const { accessToken, refreshToken } = signTokens(user._id)
  setCookies(res, accessToken, refreshToken)

  res.status(201).json({ user })
}

export async function login(req: Request, res: Response) {
  const result = loginSchema.safeParse(req.body)
  if (!result.success) {
    return res.status(400).json({ errors: result.error.flatten() })
  }

  const { email, password } = result.data

  const user = await User.findOne({ email })
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' })
  }

  const { accessToken, refreshToken } = signTokens(user._id)
  setCookies(res, accessToken, refreshToken)

  res.json({ user })
}

export async function logout(_req: Request, res: Response) {
  res.clearCookie('accessToken')
  res.clearCookie('refreshToken')
  res.json({ message: 'Logged out successfully' })
}

export async function me(req: AuthRequest, res: Response) {
  const user = await User.findById(req.userId)
  if (!user) {
    return res.status(404).json({ message: 'User not found' })
  }
  res.json({ user })
}

export async function refresh(req: Request, res: Response) {
  const token = req.cookies.refreshToken
  if (!token) {
    return res.status(401).json({ message: 'No refresh token' })
  }

  try {
    const payload = jwt.verify(token, jwtConfig.refreshSecret) as { userId: string }
    const { accessToken, refreshToken } = signTokens(payload.userId)
    setCookies(res, accessToken, refreshToken)
    res.json({ message: 'Tokens refreshed' })
  } catch {
    res.status(401).json({ message: 'Refresh token invalid or expired' })
  }
}