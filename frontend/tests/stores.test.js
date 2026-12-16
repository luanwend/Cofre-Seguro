import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { createPinia, setActivePinia } from 'pinia'
import { authApi, vaultApi } from '../src/services/api'
import { useAuthStore } from '../src/stores/auth'
import { useVaultStore } from '../src/stores/vault'

afterEach(() => { jest.restoreAllMocks() })

describe('stores', () => {
  it('autentica e sempre limpa o usuario no logout', async () => {
    setActivePinia(createPinia())
    jest.spyOn(authApi, 'login').mockResolvedValue({ id: 'user-1', email: 'teste@example.test' })
    jest.spyOn(authApi, 'logout').mockRejectedValue(new Error('offline'))
    const store = useAuthStore()
    await store.login('teste@example.test', 'senha')
    expect(store.authenticated).toBe(true)
    await store.logout()
    expect(store.user).toBeNull()
  })

  it('remove dados revelados ao limpar o cofre', async () => {
    setActivePinia(createPinia())
    jest.spyOn(vaultApi, 'reveal').mockResolvedValue({
      id: 'credential-1', title: 'Banco', username: '', password: 'segredo', url: '',
      notes: 'privado', tags: [], favorite: false, category: 'Geral', updatedAt: '2026-12-11',
    })
    const store = useVaultStore()
    await store.reveal('credential-1')
    expect(store.revealed['credential-1']?.password).toBe('segredo')
    store.clearSensitive()
    expect(store.revealed).toEqual({})
  })
})
