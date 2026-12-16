import { Op } from 'sequelize'
import { config } from '../config.js'
import { UserVaultKeyModel } from '../database/models.js'
import { sequelize } from '../database/sequelize.js'
import { rewrapDataKey } from '../services/crypto.service.js'

const keyring = { activeKeyId: config.VAULT_ACTIVE_KEY_ID, keys: config.keyring }

try {
  const storedKeys = await UserVaultKeyModel.findAll({
    where: { keyId: { [Op.ne]: keyring.activeKeyId } },
  })
  for (const stored of storedKeys) {
    const rewrapped = rewrapDataKey(stored.userId, {
      userId: stored.userId,
      keyId: stored.keyId,
      ciphertext: Buffer.from(stored.ciphertext),
      iv: Buffer.from(stored.iv),
      authTag: Buffer.from(stored.authTag),
      version: stored.version,
    }, keyring)
    await stored.update({
      keyId: rewrapped.keyId,
      ciphertext: rewrapped.ciphertext,
      iv: rewrapped.iv,
      authTag: rewrapped.authTag,
      version: rewrapped.version,
    })
  }
  console.info(`Reempacotamento concluido: ${storedKeys.length} chave(s) atualizada(s).`)
} finally {
  await sequelize.close()
}
