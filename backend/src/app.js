import express from 'express'
import { sequelize } from './database/sequelize.js'
import { errorHandler, notFound } from './middleware/errors.js'
import { configureSecurity } from './middleware/security.js'
import authRoutes from './routes/auth.routes.js'
import credentialRoutes from './routes/credential.routes.js'

export function buildApp() {
  const app = express()
  configureSecurity(app)

  app.get('/api/v1/health/live', (_req, res) => res.json({ status: 'ok' }))
  app.get('/api/v1/health/ready', async (_req, res) => {
    try {
      await sequelize.authenticate()
      res.json({ status: 'ready' })
    } catch {
      res.status(503).json({ status: 'unavailable' })
    }
  })

  app.use('/api/v1/auth', authRoutes)
  app.use('/api/v1/credentials', credentialRoutes)
  app.use(notFound)
  app.use(errorHandler)
  return app
}
