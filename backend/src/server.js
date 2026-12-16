import { buildApp } from './app.js'
import { config } from './config.js'
import { sequelize } from './database/sequelize.js'

const app = buildApp()
const server = app.listen(config.PORT, '0.0.0.0', () => {
  console.info(`API disponivel na porta ${config.PORT}`)
})

async function shutdown(signal) {
  console.info({ signal }, 'Encerrando servidor')
  server.close(async () => {
    await sequelize.close()
    process.exit(0)
  })
}

process.on('SIGTERM', () => void shutdown('SIGTERM'))
process.on('SIGINT', () => void shutdown('SIGINT'))
