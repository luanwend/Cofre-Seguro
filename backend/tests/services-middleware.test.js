import { afterEach, describe, expect, it, jest } from '@jest/globals'
import request from 'supertest'
import { buildApp } from '../src/app.js'
import { AuthTokenModel, CredentialModel, SessionModel, UserModel } from '../src/database/models.js'
import { sequelize } from '../src/database/sequelize.js'
import { deleteCredential, revealCredential, toCredentialSummary } from '../src/services/credential.service.js'
import { resetPassword } from '../src/services/auth.service.js'
import { validateCsrf } from '../src/services/session.service.js'
import { hashToken } from '../src/services/token.service.js'

afterEach(() => jest.restoreAllMocks())

describe('isolamento, tokens e middleware', () => {
  it('informa somente a existencia das notas no resumo', () => {
    const record = {
      id: 'credential-1',
      createdAt: new Date('2026-12-11T12:00:00.000Z'),
      updatedAt: new Date('2026-12-11T12:00:00.000Z'),
    }
    const payload = {
      title: 'Banco', username: 'cliente', url: 'https://example.test', tags: [],
      favorite: false, category: 'Financeiro', notes: 'conteudo privado',
    }

    const summary = toCredentialSummary(record, payload)
    expect(summary.hasNotes).toBe(true)
    expect(summary).not.toHaveProperty('notes')
    expect(toCredentialSummary(record, { ...payload, notes: '   ' }).hasNotes).toBe(false)
  })

  it('sempre filtra credenciais pelo id e pelo proprietario', async () => {
    const find = jest.spyOn(CredentialModel, 'findOne').mockResolvedValue(null)
    await expect(revealCredential('user-a', '0b519bf9-24cf-4dba-87f5-e980ce9c788f')).rejects.toMatchObject({ code: 'CREDENTIAL_NOT_FOUND' })
    expect(find).toHaveBeenCalledWith({ where: { id: '0b519bf9-24cf-4dba-87f5-e980ce9c788f', userId: 'user-a' } })

    const destroy = jest.spyOn(CredentialModel, 'destroy').mockResolvedValue(1)
    await deleteCredential('user-a', '0b519bf9-24cf-4dba-87f5-e980ce9c788f')
    expect(destroy).toHaveBeenCalledWith({ where: { id: '0b519bf9-24cf-4dba-87f5-e980ce9c788f', userId: 'user-a' } })
  })

  it('consome o reset uma unica vez e revoga as sessoes', async () => {
    const now = new Date('2026-12-11T12:00:00.000Z')
    jest.spyOn(AuthTokenModel, 'findOne').mockResolvedValue({
      id: 'token-id', userId: 'user-a', type: 'PASSWORD_RESET', usedAt: null,
      expiresAt: new Date(now.getTime() + 60_000),
    })
    jest.spyOn(AuthTokenModel, 'update').mockResolvedValue([1])
    jest.spyOn(UserModel, 'update').mockResolvedValue([1])
    const revoke = jest.spyOn(SessionModel, 'destroy').mockResolvedValue(2)
    jest.spyOn(sequelize, 'transaction').mockImplementation(async (callback) => callback({}))

    await resetPassword('token-valido-de-teste-com-mais-de-vinte-caracteres', 'Nova-senha-segura-2026!', now)
    expect(AuthTokenModel.update).toHaveBeenCalledWith(
      { usedAt: now },
      expect.objectContaining({ where: expect.objectContaining({ id: 'token-id', usedAt: null }) }),
    )
    expect(revoke).toHaveBeenCalledWith({ where: { userId: 'user-a' }, transaction: {} })
  })

  it('valida CSRF e rejeita uma origem diferente da configurada', async () => {
    const raw = 'csrf-de-teste'
    expect(() => validateCsrf({ csrfHash: hashToken(raw) }, raw)).not.toThrow()
    expect(() => validateCsrf({ csrfHash: hashToken(raw) }, 'outro')).toThrow('INVALID_CSRF')

    const response = await request(buildApp())
      .post('/api/v1/auth/verify-email')
      .set('Origin', 'https://origem-invalida.test')
      .send({ token: 'token-comprido-o-suficiente-para-validacao' })
    expect(response.status).toBe(403)
    expect(response.body).toEqual({ message: 'Origem da requisicao nao permitida' })
  })
})
