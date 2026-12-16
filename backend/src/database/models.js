import { DataTypes, Model } from 'sequelize'
import { sequelize } from './sequelize.js'

export const AuthTokenType = Object.freeze({
  EMAIL_VERIFICATION: 'EMAIL_VERIFICATION',
  PASSWORD_RESET: 'PASSWORD_RESET',
})

export class UserModel extends Model {}
UserModel.init({
  id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  email: { type: DataTypes.STRING(320), allowNull: false, unique: true },
  passwordHash: { type: DataTypes.TEXT, allowNull: false, field: 'password_hash' },
  emailVerifiedAt: { type: DataTypes.DATE, allowNull: true, field: 'email_verified_at' },
  createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
  updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
}, { sequelize, tableName: 'users', timestamps: true })

export class UserVaultKeyModel extends Model {}
UserVaultKeyModel.init({
  userId: { type: DataTypes.UUID, primaryKey: true, field: 'user_id' },
  keyId: { type: DataTypes.STRING(64), allowNull: false, field: 'key_id' },
  ciphertext: { type: DataTypes.BLOB, allowNull: false },
  iv: { type: DataTypes.BLOB, allowNull: false },
  authTag: { type: DataTypes.BLOB, allowNull: false, field: 'auth_tag' },
  version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
  createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
  updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
}, { sequelize, tableName: 'user_vault_keys', timestamps: true })

export class CredentialModel extends Model {}
CredentialModel.init({
  id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
  ciphertext: { type: DataTypes.BLOB, allowNull: false },
  iv: { type: DataTypes.BLOB, allowNull: false },
  authTag: { type: DataTypes.BLOB, allowNull: false, field: 'auth_tag' },
  version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
  createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
  updatedAt: { type: DataTypes.DATE, allowNull: false, field: 'updated_at' },
}, { sequelize, tableName: 'credentials', timestamps: true })

export class SessionModel extends Model {}
SessionModel.init({
  id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
  tokenHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true, field: 'token_hash' },
  csrfHash: { type: DataTypes.CHAR(64), allowNull: false, field: 'csrf_hash' },
  expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
  lastSeenAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: 'last_seen_at' },
  createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
}, { sequelize, tableName: 'sessions', timestamps: true, updatedAt: false })

export class AuthTokenModel extends Model {}
AuthTokenModel.init({
  id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
  type: { type: DataTypes.ENUM(...Object.values(AuthTokenType)), allowNull: false },
  tokenHash: { type: DataTypes.CHAR(64), allowNull: false, unique: true, field: 'token_hash' },
  expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
  usedAt: { type: DataTypes.DATE, allowNull: true, field: 'used_at' },
  createdAt: { type: DataTypes.DATE, allowNull: false, field: 'created_at' },
}, { sequelize, tableName: 'auth_tokens', timestamps: true, updatedAt: false })

UserModel.hasOne(UserVaultKeyModel, { foreignKey: 'userId', as: 'vaultKey', onDelete: 'CASCADE' })
UserVaultKeyModel.belongsTo(UserModel, { foreignKey: 'userId', as: 'user' })
UserModel.hasMany(CredentialModel, { foreignKey: 'userId', as: 'credentials', onDelete: 'CASCADE' })
CredentialModel.belongsTo(UserModel, { foreignKey: 'userId', as: 'user' })
UserModel.hasMany(SessionModel, { foreignKey: 'userId', as: 'sessions', onDelete: 'CASCADE' })
SessionModel.belongsTo(UserModel, { foreignKey: 'userId', as: 'user' })
UserModel.hasMany(AuthTokenModel, { foreignKey: 'userId', as: 'authTokens', onDelete: 'CASCADE' })
AuthTokenModel.belongsTo(UserModel, { foreignKey: 'userId', as: 'user' })
