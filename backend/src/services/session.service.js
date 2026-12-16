import { SessionModel } from '../database/models.js'
import { AppError, ErrorCode } from '../middleware/errors.js'
import { generateToken, hashToken, tokenMatches } from './token.service.js'

const SESSION_HOURS = 12

export async function createSession(userId, now = new Date()) {
  const token = generateToken()
  const csrfToken = generateToken()
  await SessionModel.create({
    userId,
    tokenHash: hashToken(token),
    csrfHash: hashToken(csrfToken),
    expiresAt: new Date(now.getTime() + SESSION_HOURS * 60 * 60 * 1000),
    lastSeenAt: now,
  })
  return { token, csrfToken }
}

export async function authenticateSession(token, now = new Date()) {
  if (!token) throw new AppError(ErrorCode.AUTHENTICATION_REQUIRED)
  const session = await SessionModel.findOne({ where: { tokenHash: hashToken(token) } })
  if (!session || session.expiresAt.getTime() <= now.getTime()) {
    if (session) await SessionModel.destroy({ where: { id: session.id } })
    throw new AppError(ErrorCode.SESSION_EXPIRED)
  }
  return { userId: session.userId, sessionId: session.id, csrfHash: session.csrfHash }
}

export function validateCsrf(auth, csrfToken) {
  if (!auth) throw new AppError(ErrorCode.AUTHENTICATION_REQUIRED)
  if (!csrfToken || !tokenMatches(csrfToken, auth.csrfHash)) {
    throw new AppError(ErrorCode.INVALID_CSRF)
  }
}

export async function rotateCsrf(sessionId) {
  const csrfToken = generateToken()
  await SessionModel.update({ csrfHash: hashToken(csrfToken) }, { where: { id: sessionId } })
  return csrfToken
}

export async function revokeSession(sessionId) {
  await SessionModel.destroy({ where: { id: sessionId } })
}
