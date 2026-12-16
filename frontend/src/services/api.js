export class ApiError extends Error {
  constructor(message, status, issues) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.issues = issues
  }
}

let csrfToken = ''

export function setCsrfToken(token) {
  csrfToken = token
}

export function clearCsrfToken() {
  csrfToken = ''
}

export async function request(path, options = {}) {
  const method = options.method ?? 'GET'
  const headers = new Headers({ Accept: 'application/json' })
  if (options.body !== undefined) headers.set('Content-Type', 'application/json')
  if (method !== 'GET' && csrfToken) headers.set('X-CSRF-Token', csrfToken)
  const response = await fetch(`/api/v1${path}`, {
    method,
    headers,
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    credentials: 'include',
    cache: 'no-store',
  })
  if (response.status === 204) return undefined
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(body.message ?? 'Nao foi possivel concluir a operacao', response.status, body.issues)
  }
  return body
}

export const authApi = {
  async bootstrap() {
    try {
      const result = await request('/auth/me')
      const csrf = await request('/auth/csrf')
      setCsrfToken(csrf.csrfToken)
      return result.user
    } catch {
      clearCsrfToken()
      return null
    }
  },
  async login(email, password) {
    const result = await request('/auth/login', {
      method: 'POST', body: { email, password },
    })
    setCsrfToken(result.csrfToken)
    return result.user
  },
  async logout(authenticated) {
    try {
      if (authenticated) await request('/auth/logout', { method: 'POST' })
    } finally {
      clearCsrfToken()
    }
  },
  register: (email, password) => request('/auth/register', { method: 'POST', body: { email, password } }),
  verifyEmail: (token) => request('/auth/verify-email', { method: 'POST', body: { token } }),
  forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (token, password) => request('/auth/reset-password', { method: 'POST', body: { token, password } }),
}

export const vaultApi = {
  async list() {
    return (await request('/credentials')).credentials
  },
  async reveal(id) {
    return (await request(`/credentials/${id}/reveal`)).credential
  },
  async save(payload, id) {
    return (await request(id ? `/credentials/${id}` : '/credentials', {
      method: id ? 'PUT' : 'POST', body: payload,
    })).credential
  },
  remove: (id) => request(`/credentials/${id}`, { method: 'DELETE' }),
}
