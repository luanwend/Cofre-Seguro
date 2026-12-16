export const ErrorCode = Object.freeze({
  AUTHENTICATION_REQUIRED: 'AUTHENTICATION_REQUIRED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  INVALID_CSRF: 'INVALID_CSRF',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  INVALID_OR_EXPIRED_TOKEN: 'INVALID_OR_EXPIRED_TOKEN',
  CURRENT_PASSWORD_INCORRECT: 'CURRENT_PASSWORD_INCORRECT',
  CREDENTIAL_NOT_FOUND: 'CREDENTIAL_NOT_FOUND',
  VAULT_KEY_NOT_FOUND: 'VAULT_KEY_NOT_FOUND',
})

export class AppError extends Error {
  constructor(code) {
    super(code)
    this.name = 'AppError'
    this.code = code
  }
}

const responses = {
  [ErrorCode.AUTHENTICATION_REQUIRED]: [401, 'Autenticacao necessaria'],
  [ErrorCode.SESSION_EXPIRED]: [401, 'Sessao expirada'],
  [ErrorCode.INVALID_CSRF]: [403, 'Token CSRF invalido'],
  [ErrorCode.INVALID_CREDENTIALS]: [401, 'E-mail ou senha invalidos'],
  [ErrorCode.EMAIL_NOT_VERIFIED]: [403, 'Confirme seu e-mail antes de entrar'],
  [ErrorCode.INVALID_OR_EXPIRED_TOKEN]: [400, 'Link invalido ou expirado'],
  [ErrorCode.CURRENT_PASSWORD_INCORRECT]: [401, 'Senha atual incorreta'],
  [ErrorCode.CREDENTIAL_NOT_FOUND]: [404, 'Credencial nao encontrada'],
}

export function invalidBody(res, issues) {
  return res.status(400).json({
    message: 'Dados invalidos',
    issues: issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
  })
}

export function notFound(_req, res) {
  res.status(404).json({ message: 'Rota nao encontrada' })
}

export function errorHandler(error, req, res, _next) {
  if (error instanceof AppError && responses[error.code]) {
    const [status, message] = responses[error.code]
    return res.status(status).json({ message })
  }
  req.log?.error({ errorName: error?.name ?? 'UnknownError', requestId: req.id }, 'Erro nao tratado')
  if (!res.headersSent) res.status(500).json({ message: 'Erro interno' })
}
