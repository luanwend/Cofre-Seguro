import { Router } from 'express'
import { z } from 'zod'
import { config } from '../config.js'
import { requireCsrf, requireSession, sessionCookieOptions } from '../middleware/auth.js'
import { invalidBody } from '../middleware/errors.js'
import { accountLimiter, loginLimiter } from '../middleware/security.js'
import { changePassword, forgotPassword, getCurrentUser, login, register, resetPassword, verifyEmail } from '../services/auth.service.js'
import { revokeSession, rotateCsrf } from '../services/session.service.js'

const router = Router()
const emailSchema = z.string().trim().email().max(320).transform((value) => value.toLowerCase())
const passwordSchema = z.string().min(12, 'Use pelo menos 12 caracteres').max(128)
const credentialsSchema = z.object({ email: emailSchema, password: passwordSchema }).strict()
const tokenSchema = z.object({ token: z.string().min(20).max(512) }).strict()
const genericAccountMessage = 'Se os dados informados forem validos, voce recebera as proximas instrucoes por e-mail.'

router.post('/register', accountLimiter, async (req, res) => {
  const parsed = credentialsSchema.safeParse(req.body)
  if (!parsed.success) return invalidBody(res, parsed.error.issues)
  await register(parsed.data.email, parsed.data.password)
  res.status(202).json({ message: genericAccountMessage })
})

router.post('/verify-email', async (req, res) => {
  const parsed = tokenSchema.safeParse(req.body)
  if (!parsed.success) return invalidBody(res, parsed.error.issues)
  await verifyEmail(parsed.data.token)
  res.json({ message: 'E-mail confirmado. Sua conta esta pronta.' })
})

router.post('/login', loginLimiter, async (req, res) => {
  const parsed = credentialsSchema.safeParse(req.body)
  if (!parsed.success) return invalidBody(res, parsed.error.issues)
  const result = await login(parsed.data.email, parsed.data.password)
  res.cookie(config.SESSION_COOKIE_NAME, result.token, sessionCookieOptions)
  res.set('Cache-Control', 'no-store').json({ user: result.user, csrfToken: result.csrfToken })
})

router.get('/me', requireSession, async (req, res) => {
  res.set('Cache-Control', 'no-store').json({ user: await getCurrentUser(req.auth.userId) })
})

router.get('/csrf', requireSession, async (req, res) => {
  res.set('Cache-Control', 'no-store').json({ csrfToken: await rotateCsrf(req.auth.sessionId) })
})

router.post('/logout', requireSession, requireCsrf, async (req, res) => {
  await revokeSession(req.auth.sessionId)
  res.clearCookie(config.SESSION_COOKIE_NAME, sessionCookieOptions).status(204).end()
})

router.post('/forgot-password', accountLimiter, async (req, res) => {
  const parsed = z.object({ email: emailSchema }).strict().safeParse(req.body)
  if (!parsed.success) return invalidBody(res, parsed.error.issues)
  await forgotPassword(parsed.data.email)
  res.status(202).json({ message: genericAccountMessage })
})

router.post('/reset-password', accountLimiter, async (req, res) => {
  const parsed = z.object({ token: z.string().min(20).max(512), password: passwordSchema }).strict().safeParse(req.body)
  if (!parsed.success) return invalidBody(res, parsed.error.issues)
  await resetPassword(parsed.data.token, parsed.data.password)
  res.clearCookie(config.SESSION_COOKIE_NAME, sessionCookieOptions).json({ message: 'Senha alterada. Entre novamente.' })
})

router.post('/change-password', requireSession, requireCsrf, async (req, res) => {
  const parsed = z.object({ currentPassword: z.string().max(128), newPassword: passwordSchema }).strict().safeParse(req.body)
  if (!parsed.success) return invalidBody(res, parsed.error.issues)
  await changePassword(req.auth.userId, parsed.data.currentPassword, parsed.data.newPassword)
  res.clearCookie(config.SESSION_COOKIE_NAME, sessionCookieOptions).json({ message: 'Senha alterada. Entre novamente.' })
})

export default router
