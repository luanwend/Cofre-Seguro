import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SequelizeStorage, Umzug } from 'umzug'
import { sequelize } from './sequelize.js'

const currentDirectory = dirname(fileURLToPath(import.meta.url))
const migrator = new Umzug({
  migrations: { glob: ['migrations/*.js', { cwd: currentDirectory }] },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize }),
  logger: console,
})

const direction = process.argv[2] ?? 'up'
try {
  if (direction === 'up') await migrator.up()
  else if (direction === 'down') await migrator.down({ step: 1 })
  else throw new Error('Use "up" ou "down" como argumento da migration')
} finally {
  await sequelize.close()
}
