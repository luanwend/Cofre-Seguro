import { describe, expect, it } from '@jest/globals'
import { hashPassword, passwordOptions, verifyPassword } from '../src/services/password.service.js'
import { generateToken, hashToken, tokenMatches } from '../src/services/token.service.js'

describe('senhas e tokens', () => {
  it('usa os parametros definidos para Argon2id', () => {
    expect(passwordOptions).toMatchObject({ memoryCost: 65_536, timeCost: 3, parallelism: 1 })
  })

  it('gera e verifica um hash Argon2id', async () => {
    const hash = await hashPassword('Senha-de-teste-segura-2026!')
    expect(hash).toMatch(/^\$argon2id\$/)
    await expect(verifyPassword(hash, 'Senha-de-teste-segura-2026!')).resolves.toBe(true)
    await expect(verifyPassword(hash, 'incorreta')).resolves.toBe(false)
  })

  it('mantem somente hashes SHA-256 dos tokens', () => {
    const token = generateToken()
    expect(hashToken(token)).toMatch(/^[a-f0-9]{64}$/)
    expect(tokenMatches(token, hashToken(token))).toBe(true)
    expect(tokenMatches(generateToken(), hashToken(token))).toBe(false)
  })
})
