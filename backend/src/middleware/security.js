import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import pinoHttp from 'pino-http'
import { config } from '../config.js'

export const globalLimiter = rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Muitas tentativas. Aguarde e tente novamente.' },
})

export const loginLimiter = rateLimit({
  windowMs: 60_000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Muitas tentativas. Aguarde e tente novamente.' },
})

export const accountLimiter = rateLimit({
  windowMs: 60 * 60_000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Muitas tentativas. Aguarde e tente novamente.' },
})

export function configureSecurity(app) {
  app.disable('x-powered-by')
  app.set('trust proxy', config.TRUST_PROXY)
  app.use(pinoHttp({
    level: config.NODE_ENV === 'test' ? 'silent' : config.isProduction ? 'info' : 'debug',
    redact: {
      paths: [
        'req.headers.authorization', 'req.headers.cookie', 'req.headers.x-csrf-token',
        'res.headers.set-cookie', 'password', '*.password', '*.token', 'req.body',
      ],
      censor: '[REDACTED]',
    },
  }))
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        fontSrc: ["'self'", 'data:'],
        imgSrc: ["'self'", 'data:'],
      },
    },
    crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: 'no-referrer' },
  }))
  app.use(express.json({ limit: '64kb' }))
  app.use(cookieParser())
  app.use((req, res, next) => {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next()
    if (req.get('origin') !== config.APP_ORIGIN) {
      return res.status(403).json({ message: 'Origem da requisicao nao permitida' })
    }
    next()
  })
  app.use(globalLimiter)
}
