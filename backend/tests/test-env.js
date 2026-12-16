Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://cofre:teste@localhost:5432/cofre_test',
  APP_ORIGIN: 'http://localhost:8080',
  TRUST_PROXY: 'false',
  SESSION_COOKIE_NAME: 'cofre_test_session',
  VAULT_ACTIVE_KEY_ID: 'test-key',
  VAULT_KEYRING_JSON: JSON.stringify({ 'test-key': Buffer.alloc(32, 7).toString('base64') }),
  SMTP_HOST: 'localhost',
  SMTP_PORT: '1025',
  SMTP_SECURE: 'false',
  MAIL_FROM: 'teste@example.test',
})
