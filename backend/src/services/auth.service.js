import { randomUUID } from 'node:crypto'
import { Op } from 'sequelize'
import { config } from '../config.js'
import { sequelize } from '../database/sequelize.js'
import { AuthTokenModel, AuthTokenType, SessionModel, UserModel, UserVaultKeyModel } from '../database/models.js'
import { AppError, ErrorCode } from '../middleware/errors.js'
import { createWrappedKey } from './crypto.service.js'
import { sendPasswordReset, sendVerification } from './email.service.js'
import { hashPassword, verifyPassword, verifyPasswordOrDummy } from './password.service.js'
import { createSession } from './session.service.js'
import { generateToken, hashToken } from './token.service.js'

const HOURS_24 = 24 * 60 * 60 * 1000
const MINUTES_30 = 30 * 60 * 1000
const keyring = { activeKeyId: config.VAULT_ACTIVE_KEY_ID, keys: config.keyring }

async function replaceToken(userId, type, rawToken, expiresAt) {
  await sequelize.transaction(async (transaction) => {
    await AuthTokenModel.destroy({ where: { userId, type, usedAt: null }, transaction })
    await AuthTokenModel.create({ userId, type, tokenHash: hashToken(rawToken), expiresAt }, { transaction })
  })
}

export async function register(email, password, now = new Date()) {
  const existing = await UserModel.findOne({ where: { email } })
  if (existing) {
    if (!existing.emailVerifiedAt) {
      const token = generateToken()
      await replaceToken(existing.id, AuthTokenType.EMAIL_VERIFICATION, token, new Date(now.getTime() + HOURS_24))
      await sendVerification(existing.email, token)
    }
    return
  }

  const id = randomUUID()
  const token = generateToken()
  const passwordHash = await hashPassword(password)
  const vaultKey = createWrappedKey(id, keyring)
  await sequelize.transaction(async (transaction) => {
    await UserModel.create({ id, email, passwordHash }, { transaction })
    await UserVaultKeyModel.create(vaultKey, { transaction })
    await AuthTokenModel.create({
      userId: id,
      type: AuthTokenType.EMAIL_VERIFICATION,
      tokenHash: hashToken(token),
      expiresAt: new Date(now.getTime() + HOURS_24),
    }, { transaction })
  })
  await sendVerification(email, token)
}

export async function verifyEmail(rawToken, now = new Date()) {
  const token = await AuthTokenModel.findOne({ where: { tokenHash: hashToken(rawToken) } })
  if (!token || token.type !== AuthTokenType.EMAIL_VERIFICATION || token.usedAt || token.expiresAt <= now) {
    throw new AppError(ErrorCode.INVALID_OR_EXPIRED_TOKEN)
  }
  const consumed = await sequelize.transaction(async (transaction) => {
    const [used] = await AuthTokenModel.update({ usedAt: now }, {
      where: { id: token.id, usedAt: null, expiresAt: { [Op.gt]: now } }, transaction,
    })
    if (used !== 1) return false
    await UserModel.update({ emailVerifiedAt: now }, { where: { id: token.userId }, transaction })
    return true
  })
  if (!consumed) throw new AppError(ErrorCode.INVALID_OR_EXPIRED_TOKEN)
}

export async function login(email, password) {
  const user = await UserModel.findOne({ where: { email } })
  const valid = await verifyPasswordOrDummy(user?.passwordHash, password)
  if (!user || !valid) throw new AppError(ErrorCode.INVALID_CREDENTIALS)
  if (!user.emailVerifiedAt) throw new AppError(ErrorCode.EMAIL_NOT_VERIFIED)
  const session = await createSession(user.id)
  return { user: { id: user.id, email: user.email }, ...session }
}

export async function getCurrentUser(userId) {
  const user = await UserModel.findByPk(userId, { attributes: ['id', 'email', 'createdAt'] })
  return user ? { id: user.id, email: user.email, createdAt: user.createdAt } : null
}

export async function forgotPassword(email, now = new Date()) {
  const user = await UserModel.findOne({ where: { email } })
  if (!user?.emailVerifiedAt) return
  const token = generateToken()
  await replaceToken(user.id, AuthTokenType.PASSWORD_RESET, token, new Date(now.getTime() + MINUTES_30))
  await sendPasswordReset(user.email, token)
}

export async function resetPassword(rawToken, password, now = new Date()) {
  const token = await AuthTokenModel.findOne({ where: { tokenHash: hashToken(rawToken) } })
  if (!token || token.type !== AuthTokenType.PASSWORD_RESET || token.usedAt || token.expiresAt <= now) {
    throw new AppError(ErrorCode.INVALID_OR_EXPIRED_TOKEN)
  }
  const passwordHash = await hashPassword(password)
  const consumed = await sequelize.transaction(async (transaction) => {
    const [used] = await AuthTokenModel.update({ usedAt: now }, {
      where: { id: token.id, usedAt: null, expiresAt: { [Op.gt]: now } }, transaction,
    })
    if (used !== 1) return false
    await UserModel.update({ passwordHash }, { where: { id: token.userId }, transaction })
    await SessionModel.destroy({ where: { userId: token.userId }, transaction })
    return true
  })
  if (!consumed) throw new AppError(ErrorCode.INVALID_OR_EXPIRED_TOKEN)
}

export async function changePassword(userId, currentPassword, newPassword) {
  const user = await UserModel.findByPk(userId)
  if (!user) throw new AppError(ErrorCode.AUTHENTICATION_REQUIRED)
  if (!await verifyPassword(user.passwordHash, currentPassword)) {
    throw new AppError(ErrorCode.CURRENT_PASSWORD_INCORRECT)
  }
  const passwordHash = await hashPassword(newPassword)
  await sequelize.transaction(async (transaction) => {
    await UserModel.update({ passwordHash }, { where: { id: user.id }, transaction })
    await SessionModel.destroy({ where: { userId: user.id }, transaction })
  })
}
