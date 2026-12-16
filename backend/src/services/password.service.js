import argon2 from 'argon2'

export const passwordOptions = Object.freeze({
  type: argon2.argon2id,
  memoryCost: 65_536,
  timeCost: 3,
  parallelism: 1,
  hashLength: 32,
  saltLength: 16,
})

const dummyHash = argon2.hash('dummy-password-used-only-for-timing-equalization', passwordOptions)

export function hashPassword(password) {
  return argon2.hash(password, passwordOptions)
}

export async function verifyPassword(hash, password) {
  try {
    return await argon2.verify(hash, password)
  } catch {
    return false
  }
}

export async function verifyPasswordOrDummy(hash, password) {
  return verifyPassword(hash ?? await dummyHash, password)
}
