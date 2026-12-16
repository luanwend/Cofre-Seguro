# Documento de apresentação — Cofre Seguro

## 1. Visão geral

O Cofre Seguro é um gerenciador de senhas multiusuário criado como projeto de estudo. Ele permite cadastrar e confirmar uma conta, recuperar a senha de acesso e criar, pesquisar, editar, favoritar, revelar e excluir credenciais.

O foco principal é demonstrar como várias medidas de segurança trabalham em conjunto. A interface é responsiva e acessível, enquanto o backend evita armazenar o conteúdo do cofre em texto puro.

## 2. Funcionamento

O navegador carrega a aplicação Vue pelo Nginx. As chamadas em `/api` são encaminhadas ao Express, que valida os dados com Zod, verifica sessão, Origin e CSRF e então chama um serviço. O serviço aplica as regras e usa o Sequelize para acessar o PostgreSQL.

```text
Usuário
  ↓
Vue 3 + Vuetify + Pinia
  ↓
Nginx → API REST Express
               ↓
          services
          ↙       ↘
Sequelize/PostgreSQL   Nodemailer/Mailpit
```

No cadastro, a senha da conta recebe hash Argon2id. O backend também gera uma chave de dados, ou DEK, exclusiva para o usuário. Essa DEK é cifrada por uma chave mestra do servidor. Quando uma credencial é salva, todos os campos — inclusive título, usuário, URL, senha, notas, tags e favorito — formam um único payload cifrado com a DEK.

No login, o servidor cria um token de sessão aleatório. O token fica apenas no cookie `HttpOnly`; o banco guarda seu hash. A aplicação recebe separadamente um token CSRF mantido somente em memória.

## 3. Arquitetura escolhida

A versão final usa uma arquitetura em camadas simples. A Clean Architecture anterior foi removida porque criava muitas interfaces, mappers, gateways e arquivos duplicados para o tamanho deste projeto de estudo.

No backend:

- `routes/` recebe HTTP e valida os dados;
- `services/` contém autenticação, sessões, criptografia, e-mail e regras do cofre;
- `database/` contém conexão, modelos Sequelize e migrations;
- `middleware/` concentra segurança, autenticação e respostas de erro;
- `app.js` monta a API e `server.js` controla o processo.

No frontend:

- `views/` contém as telas;
- `components/` contém elementos reutilizáveis;
- `stores/` guarda o estado de autenticação e cofre;
- `services/` concentra HTTP, clipboard e geração de senhas;
- `router.js`, `pinia.js` e `plugins/` configuram a aplicação.

Essa estrutura mantém separação de responsabilidades sem esconder o fluxo em abstrações desnecessárias.

## 4. Ferramentas e motivos

| Ferramenta | Uso no projeto | Motivo da escolha |
| --- | --- | --- |
| Node.js + JavaScript ESM | backend | reduz a barreira de entrada para estudo |
| Express 5 | API HTTP | ecossistema conhecido e fluxo explícito de middlewares |
| Vue 3 + JavaScript ESM | interface | componentes reativos com uma linguagem acessível para estudo |
| Vuetify | formulários, cards e diálogos | consistência visual, responsividade e acessibilidade |
| Vite | desenvolvimento e build | atualização rápida e bundle otimizado; removê-lo exigiria outro pipeline |
| Pinia | estado no navegador | integração oficial e API pequena |
| Sequelize 6 | ORM | modelos explícitos e compatibilidade estável com PostgreSQL |
| Umzug | migrations | controla o schema sem usar `sequelize.sync()` |
| PostgreSQL | persistência | integridade relacional, transações e suporte a `BYTEA` |
| Nodemailer + Mailpit | e-mail | fluxo realista e inspeção local das mensagens |
| Jest | testes unitários | ferramenta conhecida e usada nos dois workspaces |
| Playwright | testes E2E | valida o fluxo real no navegador e no Mailpit |
| Docker Compose | ambiente | sobe banco, e-mail, API e frontend de forma reproduzível |

## 5. Por que Argon2id em vez de bcrypt

Argon2id foi mantido porque é apropriado para uma aplicação nova focada em segurança. Além do custo de CPU, ele permite definir custo de memória. Isso torna ataques paralelos com GPUs e hardware especializado mais caros.

Neste projeto são usados 64 MiB de memória, três iterações, paralelismo 1, salt aleatório de 16 bytes e saída de 32 bytes. O bcrypt continua válido em muitos sistemas, especialmente os existentes, mas não oferece o mesmo custo de memória e normalmente considera apenas os primeiros 72 bytes da entrada. Por isso, quando Argon2id está disponível, ele é a escolha mais adequada aqui.

## 6. Proteção do cofre

Cada usuário recebe uma DEK aleatória de 256 bits. A DEK é protegida pela chave mestra ativa. Cada credencial usa AES-256-GCM, que fornece confidencialidade e autenticação do conteúdo.

O nonce aleatório possui 96 bits. O AAD vincula o ciphertext ao usuário, ao ID da credencial e à versão criptográfica. Assim, mover um ciphertext para outro usuário ou registro faz a autenticação falhar.

O banco mantém fora do payload somente IDs, proprietário, datas e metadados criptográficos. O sistema permite rotacionar a chave mestra reempacotando as DEKs, sem recifrar todas as credenciais.

## 7. Sessões e segurança web

- cookie de sessão `HttpOnly`, `SameSite=Strict` e `Secure` em produção;
- token de sessão armazenado no banco somente como SHA-256;
- duração absoluta de 12 horas, sem expiração por inatividade;
- CSRF vinculado à sessão e validação exata de `Origin`;
- Helmet com CSP, limite JSON de 64 KiB e rate limiting;
- respostas genéricas para evitar enumeração de contas;
- logs Pino com corpos, cookies, senhas e tokens redigidos;
- confirmação de e-mail obrigatória e reset de uso único;
- filtro por `userId` em toda operação de credencial.

O valor revelado é removido do estado ao fechar, trocar de rota, ocultar a aba ou sair da conta. Ocultar a aba não encerra a sessão. O clipboard só é limpo se ainda contiver exatamente o valor copiado.

## 8. Correções importantes da versão final

O login falhava porque o Sequelize validava `lastSeenAt` antes de o valor padrão do PostgreSQL ser aplicado. A correção define `DataTypes.NOW` no modelo e envia explicitamente o mesmo instante ao criar a sessão.

Na interface, o botão “Ir para o login” mantém fundo verde e recebe texto escuro explícito para contraste. A regra global de foco foi removida dos campos para eliminar o quadrado externo; os componentes Vuetify mantêm sua borda e seu label internos de foco, enquanto botões e links continuam com foco visível.

## 9. Testes

O Jest testa criptografia e AAD, rotação da DEK, Argon2id, tokens, modelos, criação de sessão, reset, revogação, isolamento, Origin, CSRF, cliente HTTP, clipboard, gerador de senhas e stores.

O Playwright percorre o cadastro, confirmação via Mailpit, login, CRUD do cofre, reset preservando credenciais e isolamento entre contas. Também cobre visualmente as três regressões corrigidas.

## 10. Modelo de confiança e limitações

O servidor precisa acessar a chave mestra para descriptografar cofres quando autorizado. Portanto, um operador que controle a chave e o processo do backend possui capacidade técnica para ler os dados. O projeto não é *zero-knowledge*.

Também não inclui 2FA, compartilhamento ou extensão de navegador. Antes de uso real seriam necessários TLS, secret manager, SMTP de produção, backups testados, monitoramento e revisão de segurança independente.

## 11. Conclusão

O projeto combina uma arquitetura fácil de explicar com controles de segurança relevantes. A simplificação reduziu arquivos e abstrações, sem alterar schema, ciphertexts, rotas ou dados existentes. O resultado é adequado para apresentação e estudo porque o caminho entre uma requisição, a regra de negócio e a persistência pode ser acompanhado diretamente.
