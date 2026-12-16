# Cofre Seguro

Gerenciador de senhas multiusuário desenvolvido para estudo. O backend usa Node.js/Express e o frontend Vue 3/Vuetify. Todo o conteúdo das credenciais é cifrado antes de ser salvo no PostgreSQL.

> A criptografia ocorre no servidor. Quem controla o backend e as chaves mestras possui capacidade técnica para acessar os cofres; este projeto não é *zero-knowledge*.

## Tecnologias

- Backend: Node.js, Express 5, JavaScript ESM, Sequelize, Umzug e Zod.
- Frontend: Vue 3, Vuetify, Pinia, Vue Router, JavaScript ESM e Vite.
- Segurança: Argon2id, AES-256-GCM, sessões opacas, CSRF e Helmet.
- Infraestrutura: PostgreSQL, Nginx, Mailpit e Docker Compose.
- Testes: Jest e Playwright.

## Arquitetura

```text
Navegador → Nginx/Vue → Express → Serviços → Sequelize → PostgreSQL
                                  └────────→ SMTP/Mailpit
```

O projeto utiliza camadas simples: rotas tratam HTTP e validação, serviços concentram regras e segurança, e modelos Sequelize cuidam da persistência.

```text
backend/src/                 frontend/src/
├── database/               ├── components/
├── middleware/             ├── views/
├── routes/                 ├── stores/
├── services/               ├── services/
├── scripts/                └── plugins/
├── app.js
└── server.js
```

## Segurança

- Senhas de conta com Argon2id: 64 MiB, 3 iterações e salt aleatório.
- Uma DEK aleatória por usuário, protegida pela chave mestra ativa.
- Credenciais cifradas integralmente com AES-256-GCM e AAD.
- Tokens de sessão armazenados no banco somente como SHA-256.
- Cookies `HttpOnly`, `SameSite=Strict` e `Secure` em produção.
- Proteção CSRF, validação de `Origin`, CSP, rate limiting e limite de 64 KiB.
- Confirmação de e-mail e reset de senha com tokens de uso único.
- Consultas do cofre sempre filtradas pelo proprietário.

O reset de senha revoga sessões, mas preserva o cofre cifrado.

## Executar com Docker

Requisitos: Docker Engine e Docker Compose v2.

```powershell
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Edite `.env`, troque `POSTGRES_PASSWORD` e configure a chave gerada:

```dotenv
VAULT_ACTIVE_KEY_ID=local-2026-01
VAULT_KEYRING_JSON={"local-2026-01":"BASE64_GERADO_AQUI"}
```

Inicie os serviços:

```powershell
docker compose up --build
```

- Aplicação: <http://localhost:8080>
- Mailpit: <http://localhost:8025>

Para parar sem apagar dados:

```powershell
docker compose down
```

> Não use `docker compose down -v` durante atualizações: esse comando apaga usuários e cofres.

## Desenvolvimento local

Com PostgreSQL e SMTP disponíveis:

```powershell
npm install
npm run db:migrate:dev -w backend
npm run dev -w backend
```

Em outro terminal:

```powershell
npm run dev -w frontend
```

Para o Vite, configure `APP_ORIGIN=http://localhost:5173`.

## Testes e build

```powershell
npm run typecheck
npm test
npm run build
npm run audit:prod
```

E2E, com o Docker Compose em execução:

```powershell
npx playwright install chromium
npm run e2e
```

## Migrations e rotação de chaves

```powershell
npm run db:migrate -w backend
npm run db:migrate:undo -w backend
docker compose exec backend npm run keys:rewrap -w backend
```

Na rotação, mantenha a chave antiga no keyring até confirmar que todas as DEKs foram reempacotadas. O processo não recifra todas as credenciais.

## Observações

- Backups precisam incluir o PostgreSQL e todas as chaves ainda referenciadas.
- Perder o keyring torna os cofres irrecuperáveis.
- Produção exige TLS, secret manager, SMTP real e revisão de segurança.
- Não inclui 2FA, compartilhamento ou extensão de navegador.
