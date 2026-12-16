import { config } from '../config.js'
import { AppError, ErrorCode } from './errors.js'
import { authenticateSession, validateCsrf } from '../services/session.service.js'

export const sessionCookieOptions = Object.freeze({
  path: '/',
  httpOnly: true,
  sameSite: 'strict',
  secure: config.isProduction,
})

export async function requireSession(req, res, next) {
  try {
    req.auth = await authenticateSession(req.cookies?.[config.SESSION_COOKIE_NAME])
    next()
  } catch (error) {
    if (error instanceof AppError && error.code === ErrorCode.SESSION_EXPIRED) {
      res.clearCookie(config.SESSION_COOKIE_NAME, sessionCookieOptions)
    }
    next(error)
  }
}

export function requireCsrf(req, _res, next) {
  try {
    const header = req.get('x-csrf-token')
    validateCsrf(req.auth, header || undefined)
    next()
  } catch (error) {
    next(error)
  }
}
