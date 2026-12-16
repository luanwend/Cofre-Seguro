export const initialSchema = `
CREATE TYPE "AuthTokenType" AS ENUM ('EMAIL_VERIFICATION', 'PASSWORD_RESET');
CREATE TABLE "users" (
  "id" UUID NOT NULL, "email" VARCHAR(320) NOT NULL, "password_hash" TEXT NOT NULL,
  "email_verified_at" TIMESTAMP(3), "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE TABLE "user_vault_keys" (
  "user_id" UUID NOT NULL, "key_id" VARCHAR(64) NOT NULL, "ciphertext" BYTEA NOT NULL,
  "iv" BYTEA NOT NULL, "auth_tag" BYTEA NOT NULL, "version" INTEGER NOT NULL DEFAULT 1,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "user_vault_keys_pkey" PRIMARY KEY ("user_id"),
  CONSTRAINT "user_vault_keys_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "credentials" (
  "id" UUID NOT NULL, "user_id" UUID NOT NULL, "ciphertext" BYTEA NOT NULL,
  "iv" BYTEA NOT NULL, "auth_tag" BYTEA NOT NULL, "version" INTEGER NOT NULL DEFAULT 1,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "credentials_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "credentials_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "credentials_user_id_updated_at_idx" ON "credentials"("user_id", "updated_at");
CREATE TABLE "sessions" (
  "id" UUID NOT NULL, "user_id" UUID NOT NULL, "token_hash" CHAR(64) NOT NULL,
  "csrf_hash" CHAR(64) NOT NULL, "expires_at" TIMESTAMP(3) NOT NULL,
  "last_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sessions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");
CREATE TABLE "auth_tokens" (
  "id" UUID NOT NULL, "user_id" UUID NOT NULL, "type" "AuthTokenType" NOT NULL,
  "token_hash" CHAR(64) NOT NULL, "expires_at" TIMESTAMP(3) NOT NULL,
  "used_at" TIMESTAMP(3), "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "auth_tokens_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "auth_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "auth_tokens_token_hash_key" ON "auth_tokens"("token_hash");
CREATE INDEX "auth_tokens_user_id_type_idx" ON "auth_tokens"("user_id", "type");
CREATE INDEX "auth_tokens_expires_at_idx" ON "auth_tokens"("expires_at");
`

export async function up({ context }) {
  await context.sequelize.query(initialSchema)
}

export async function down({ context }) {
  await context.sequelize.query(`
    DROP TABLE IF EXISTS "auth_tokens";
    DROP TABLE IF EXISTS "sessions";
    DROP TABLE IF EXISTS "credentials";
    DROP TABLE IF EXISTS "user_vault_keys";
    DROP TABLE IF EXISTS "users";
    DROP TYPE IF EXISTS "AuthTokenType";
  `)
}
