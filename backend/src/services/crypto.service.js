import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

export const CRYPTO_VERSION = 1

function assertKey(key) {
  if (!Buffer.isBuffer(key) || key.length !== 32) throw new Error('A chave AES deve ter 32 bytes')
}

export function encryptAesGcm(key, plaintext, aad) {
  assertKey(key)
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(aad)
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()])
  return { ciphertext, iv, authTag: cipher.getAuthTag() }
}

export function decryptAesGcm(key, blob, aad) {
  assertKey(key)
  const decipher = createDecipheriv('aes-256-gcm', key, blob.iv)
  decipher.setAAD(aad)
  decipher.setAuthTag(blob.authTag)
  return Buffer.concat([decipher.update(blob.ciphertext), decipher.final()])
}

const vaultKeyAad = (userId, version = CRYPTO_VERSION) => Buffer.from(`vault-key:${userId}:v${version}`, 'utf8')
const credentialAad = (userId, credentialId, version = CRYPTO_VERSION) => Buffer.from(`credential:${userId}:${credentialId}:v${version}`, 'utf8')

export function generateDataKey() {
  return randomBytes(32)
}

export function wrapDataKey(userId, dataKey, keyring) {
  const masterKey = keyring.keys.get(keyring.activeKeyId)
  if (!masterKey) throw new Error('Chave mestra ativa indisponivel')
  return {
    ...encryptAesGcm(masterKey, dataKey, vaultKeyAad(userId)),
    keyId: keyring.activeKeyId,
    version: CRYPTO_VERSION,
  }
}

export function unwrapDataKey(userId, wrapped, keys) {
  const masterKey = keys.get(wrapped.keyId)
  if (!masterKey) throw new Error(`Chave mestra ${wrapped.keyId} indisponivel`)
  return decryptAesGcm(masterKey, wrapped, vaultKeyAad(userId, wrapped.version))
}

export function encryptCredential(userId, credentialId, dataKey, value) {
  return {
    ...encryptAesGcm(dataKey, Buffer.from(JSON.stringify(value), 'utf8'), credentialAad(userId, credentialId)),
    version: CRYPTO_VERSION,
  }
}

export function decryptCredential(userId, credentialId, dataKey, blob) {
  const plaintext = decryptAesGcm(dataKey, blob, credentialAad(userId, credentialId, blob.version))
  return JSON.parse(plaintext.toString('utf8'))
}

export function createWrappedKey(userId, keyring) {
  return { userId, ...wrapDataKey(userId, generateDataKey(), keyring) }
}

export function rewrapDataKey(userId, wrapped, keyring) {
  return { userId, ...wrapDataKey(userId, unwrapDataKey(userId, wrapped, keyring.keys), keyring) }
}
