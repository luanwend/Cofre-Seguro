import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { ApiError, clearCsrfToken, request, setCsrfToken } from '../src/services/api'

class TestHeaders {
  constructor(initial) {
    this.values = new Map()
    if (initial instanceof TestHeaders) initial.values.forEach((value, key) => this.values.set(key, value))
    else Object.entries(initial ?? {}).forEach(([key, value]) => this.set(key, value))
  }
  set(key, value) { this.values.set(key.toLowerCase(), value) }
  get(key) { return this.values.get(key.toLowerCase()) ?? null }
}

Object.defineProperty(globalThis, 'Headers', {
  configurable: true,
  writable: true,
  value: TestHeaders,
})

afterEach(() => {
  clearCsrfToken()
  jest.restoreAllMocks()
})

describe('cliente HTTP', () => {
  it('envia cookie, JSON e CSRF em mutacoes', async () => {
    setCsrfToken('csrf-seguro')
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true }),
    })
    Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: fetchMock })
    await request('/teste', { method: 'POST', body: { value: 1 } })
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/teste', expect.objectContaining({
      credentials: 'include', cache: 'no-store', method: 'POST', body: '{"value":1}',
    }))
    const options = fetchMock.mock.calls[0][1]
    expect(new Headers(options.headers).get('X-CSRF-Token')).toBe('csrf-seguro')
  })

  it('transforma respostas de erro em ApiError', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: 'E-mail ou senha invalidos' }),
    })
    Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: fetchMock })
    await expect(request('/auth/login', { method: 'POST' })).rejects.toEqual(
      expect.objectContaining({ status: 401, message: 'E-mail ou senha invalidos' }),
    )
  })
})
