import { randomUUID } from 'node:crypto'
import { config } from '../config.js'
import { CredentialModel, UserVaultKeyModel } from '../database/models.js'
import { AppError, ErrorCode } from '../middleware/errors.js'
import { decryptCredential, encryptCredential, rewrapDataKey, unwrapDataKey } from './crypto.service.js'

const keyring = { activeKeyId: config.VAULT_ACTIVE_KEY_ID, keys: config.keyring }

const encryptedRecord = (model) => ({
  id: model.id,
  userId: model.userId,
  ciphertext: Buffer.from(model.ciphertext),
  iv: Buffer.from(model.iv),
  authTag: Buffer.from(model.authTag),
  version: model.version,
  createdAt: model.createdAt,
  updatedAt: model.updatedAt,
})

const wrappedKey = (model) => ({
  userId: model.userId,
  keyId: model.keyId,
  ciphertext: Buffer.from(model.ciphertext),
  iv: Buffer.from(model.iv),
  authTag: Buffer.from(model.authTag),
  version: model.version,
})

async function getDataKey(userId) {
  const stored = await UserVaultKeyModel.findByPk(userId)
  if (!stored) throw new AppError(ErrorCode.VAULT_KEY_NOT_FOUND)
  const current = wrappedKey(stored)
  const dataKey = unwrapDataKey(userId, current, keyring.keys)
  if (current.keyId !== keyring.activeKeyId) {
    const rewrapped = rewrapDataKey(userId, current, keyring)
    await UserVaultKeyModel.update({
      keyId: rewrapped.keyId,
      ciphertext: rewrapped.ciphertext,
      iv: rewrapped.iv,
      authTag: rewrapped.authTag,
      version: rewrapped.version,
    }, { where: { userId } })
  }
  return dataKey
}

export function toCredentialSummary(record, payload) {
  return {
    id: record.id,
    title: payload.title,
    username: payload.username,
    url: payload.url,
    tags: payload.tags,
    favorite: payload.favorite,
    category: payload.category,
    hasNotes: Boolean(payload.notes?.trim()),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

export async function listCredentials(userId) {
  const [dataKey, models] = await Promise.all([
    getDataKey(userId),
    CredentialModel.findAll({ where: { userId }, order: [['updatedAt', 'DESC']] }),
  ])
  return models.map((model) => {
    const record = encryptedRecord(model)
    return toCredentialSummary(record, decryptCredential(userId, record.id, dataKey, record))
  })
}

export async function createCredential(userId, payload) {
  const id = randomUUID()
  const encrypted = encryptCredential(userId, id, await getDataKey(userId), payload)
  const record = encryptedRecord(await CredentialModel.create({ id, userId, ...encrypted }))
  return toCredentialSummary(record, payload)
}

export async function revealCredential(userId, id) {
  const model = await CredentialModel.findOne({ where: { id, userId } })
  if (!model) throw new AppError(ErrorCode.CREDENTIAL_NOT_FOUND)
  const record = encryptedRecord(model)
  const payload = decryptCredential(userId, id, await getDataKey(userId), record)
  return { id, ...payload, updatedAt: record.updatedAt }
}

export async function updateCredential(userId, id, payload) {
  const model = await CredentialModel.findOne({ where: { id, userId } })
  if (!model) throw new AppError(ErrorCode.CREDENTIAL_NOT_FOUND)
  await model.update(encryptCredential(userId, id, await getDataKey(userId), payload))
  return toCredentialSummary(encryptedRecord(model), payload)
}

export async function deleteCredential(userId, id) {
  const deleted = await CredentialModel.destroy({ where: { id, userId } })
  if (deleted !== 1) throw new AppError(ErrorCode.CREDENTIAL_NOT_FOUND)
}
