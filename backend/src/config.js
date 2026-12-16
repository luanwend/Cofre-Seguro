import { z } from 'zod'

const booleanString = z.string().default('false').transform((value) => value.toLowerCase() === 'true')

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  DATABASE_URL: z.string().min(1),
  APP_ORIGIN: z.string().url(),
  TRUST_PROXY: booleanString,
  SESSION_COOKIE_NAME: z.string().min(1).default('cofre_session'),
  VAULT_KEYRING_JSON: z.string().min(1),
  VAULT_ACTIVE_KEY_ID: z.string().min(1).max(64),
  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.coerce.number().int().min(1).max(65_535).default(1025),
  SMTP_SECURE: booleanString,
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  MAIL_FROM: z.string().min(1),
})

function parseKeyring(raw) {
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('VAULT_KEYRING_JSON deve conter JSON valido')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('VAULT_KEYRING_JSON deve ser um objeto')
  }
  const entries = Object.entries(parsed).map(([id, value]) => {
    if (!id || typeof value !== 'string') throw new Error('Chave do keyring invalida')
    const key = Buffer.from(value, 'base64')
    if (key.length !== 32) throw new Error(`A chave ${id} deve ter exatamente 32 bytes`)
    return [id, key]
  })
  return new Map(entries)
}

const env = schema.parse(process.env)
const keyring = parseKeyring(env.VAULT_KEYRING_JSON)
if (!keyring.has(env.VAULT_ACTIVE_KEY_ID)) {
  throw new Error('VAULT_ACTIVE_KEY_ID nao existe em VAULT_KEYRING_JSON')
}

export const config = Object.freeze({
  ...env,
  keyring,
  isProduction: env.NODE_ENV === 'production',
})
