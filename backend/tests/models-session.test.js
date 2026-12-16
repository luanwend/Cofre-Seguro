import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { DataTypes } from 'sequelize'
import { AuthTokenModel, CredentialModel, SessionModel, UserModel, UserVaultKeyModel } from '../src/database/models.js'
import { initialSchema } from '../src/database/migrations/20261128000000-initial-schema.js'
import { authenticateSession, createSession } from '../src/services/session.service.js'

afterEach(() => jest.restoreAllMocks())

describe('modelos e sessoes', () => {
  it('mapeia as tabelas sem campos plaintext de credenciais', () => {
    expect([UserModel.tableName, UserVaultKeyModel.tableName, CredentialModel.tableName, SessionModel.tableName, AuthTokenModel.tableName]).toEqual([
      'users', 'user_vault_keys', 'credentials', 'sessions', 'auth_tokens',
    ])
    expect(UserModel.getAttributes().passwordHash.field).toBe('password_hash')
    expect(String(CredentialModel.getAttributes().ciphertext.type)).toBe('BYTEA')
    expect(SessionModel.getAttributes().lastSeenAt.defaultValue).toBeInstanceOf(DataTypes.NOW)
    expect(initialSchema).not.toMatch(/"(title|password|notes|url)"\s/)
  })

  it('envia lastSeenAt explicitamente ao criar uma sessao', async () => {
    const now = new Date('2026-12-11T12:00:00.000Z')
    const create = jest.spyOn(SessionModel, 'create').mockResolvedValue({})
    await createSession('6bcf0f15-5226-4e0c-a3de-47c865bb1322', now)
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ lastSeenAt: now }))
  })

  it('mantem valida uma sessao antiga que ainda esta dentro das 12 horas', async () => {
    const now = new Date('2026-12-11T12:00:00.000Z')
    jest.spyOn(SessionModel, 'findOne').mockResolvedValue({
      id: 'session-1',
      userId: 'user-1',
      csrfHash: Buffer.from('csrf-hash'),
      expiresAt: new Date('2026-12-11T13:00:00.000Z'),
      lastSeenAt: new Date('2026-12-11T10:00:00.000Z'),
    })
    const destroy = jest.spyOn(SessionModel, 'destroy').mockResolvedValue(1)
    const update = jest.spyOn(SessionModel, 'update').mockResolvedValue([1])

    await expect(authenticateSession('token-de-sessao', now)).resolves.toMatchObject({
      userId: 'user-1', sessionId: 'session-1',
    })
    expect(destroy).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
  })

  it('rejeita e remove uma sessao que ultrapassou 12 horas', async () => {
    const now = new Date('2026-12-11T12:00:00.000Z')
    jest.spyOn(SessionModel, 'findOne').mockResolvedValue({
      id: 'session-expired',
      userId: 'user-1',
      csrfHash: Buffer.from('csrf-hash'),
      expiresAt: new Date('2026-12-11T11:59:59.000Z'),
      lastSeenAt: new Date('2026-12-11T11:59:00.000Z'),
    })
    const destroy = jest.spyOn(SessionModel, 'destroy').mockResolvedValue(1)

    await expect(authenticateSession('token-expirado', now)).rejects.toMatchObject({ code: 'SESSION_EXPIRED' })
    expect(destroy).toHaveBeenCalledWith({ where: { id: 'session-expired' } })
  })
})
