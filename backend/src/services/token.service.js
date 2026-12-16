import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

export function generateToken(bytes = 32) {
  return randomBytes(bytes).toString('base64url')
}

export function hashToken(token) {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

export function tokenMatches(token, expectedHash) {
  const actual = Buffer.from(hashToken(token), 'hex')
  const expected = Buffer.from(expectedHash, 'hex')
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}
