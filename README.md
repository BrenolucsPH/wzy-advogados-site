# Site WZY Advogados

Site institucional do escritório: apresentação, áreas de atuação (Direito do Trabalho e Direito Civil), perguntas frequentes com chat de dúvidas, formulário de contato e páginas legais.

- Páginas geradas no build (HTML estático) e servidas por um servidor Node/Express.
- Formulário de contato grava no SQLite embutido do Node e avisa o escritório por e-mail (SMTP).
- Sem login, sem painel, sem pagamento, sem IA, sem rastreadores de terceiros.

## Requisitos

- Node.js 24 ou superior (usa `node:sqlite` e `--env-file-if-exists`).

## Rodar localmente

```powershell
npm ci
```

```powershell
Copy-Item .env.example .env
```

```powershell
npm run dev
```

Abra http://localhost:3000. Sem SMTP configurado, os contatos ficam guardados no banco (`data/wzy.sqlite`) e o log avisa que o e-mail está desativado.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run build` | Gera as páginas em `dist/` |
| `npm start` | Inicia o servidor (precisa de `dist/`) |
| `npm run dev` | Build + servidor reiniciando a cada mudança no servidor |
| `npm run check` | Lint + verificação de tipos + testes (rode antes de cada entrega) |
| `npm test` | Build + testes automatizados |
| `npm run og` | Gera a imagem de compartilhamento `src/site/static/og.png` (usa o Chrome) |
| `npm run backup` | Cria cópia verificada do banco em `backups/` (mantém as 30 mais recentes) |
| `npm run restore -- <arquivo>` | Restaura um backup (com o servidor parado) |

## Variáveis de ambiente

Todas estão em `.env.example`. O servidor valida as variáveis ao iniciar e não sobe se faltar algo obrigatório.

| Variável | Obrigatória | Uso |
|---|---|---|
| `NODE_ENV` | sim | `development`, `staging` ou `production` |
| `SITE_URL` | sim | URL pública com `https://` fora do desenvolvimento |
| `PORT` | não | Porta (padrão 3000) |
| `TRUST_PROXY` | em produção | Número de proxies na frente (1 na maioria das hospedagens) |
| `DATABASE_PATH` | não | Arquivo SQLite, fora da pasta pública |
| `LEAD_RETENTION_DAYS` | não | Prazo de guarda dos contatos (padrão 180) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | em staging/production | Envio do aviso de novo contato |
| `LEADS_INBOX` | em staging/production | Caixa que recebe os avisos |
| `FIRM_*` | recomendadas | Dados públicos do escritório. Campo vazio não aparece no site |
| `DPO_NAME`, `PRIVACY_EMAIL` | recomendadas | Encarregado de dados (aparece na Política de Privacidade) |

As variáveis `FIRM_*`, `DPO_NAME`, `PRIVACY_EMAIL`, `SITE_URL` e `LEAD_RETENTION_DAYS` são lidas no **build**: mude e rode `npm run build` de novo.

### Ambientes (EXT-03)

Use um `.env` por ambiente, com credenciais próprias:

- **development**: sem SMTP, `robots.txt` bloqueia indexação.
- **staging** (homologação): SMTP de teste (ex.: caixa de testes do provedor), `robots.txt` bloqueia indexação.
- **production**: SMTP real, HTTPS obrigatório, indexação liberada.

Nunca copie a senha SMTP de produção para outros ambientes.

## Publicar

O site precisa de um servidor Node com disco persistente para o arquivo SQLite. Recomendação: hospedagem com região em São Paulo (dados no Brasil) e disco persistente, por exemplo Fly.io (região `gru`) com volume, ou uma VPS no Brasil. Coloque o Cloudflare (ou a CDN da hospedagem) na frente para servir os arquivos estáticos (PERF-22).

### Com Docker

```powershell
docker build -t wzy-site --build-arg SITE_URL=https://www.seudominio.com.br --build-arg FIRM_OAB_REGISTRATION="..." .
```

```powershell
docker run -p 3000:3000 -v wzy-data:/data --env-file .env.production wzy-site
```

### Checklist antes de publicar

1. Preencher `FIRM_LEGAL_NAME`, `FIRM_CNPJ`, `FIRM_OAB_REGISTRATION` (o build avisa se faltar).
2. Revisar com advogado: Política de Privacidade, Termos de Uso, perguntas frequentes e textos das páginas.
3. Configurar SMTP e DNS do domínio (SPF, DKIM, DMARC). Veja RELATORIO.md.
4. `TRUST_PROXY=1` e `SITE_URL` com `https://`.
5. Agendar `npm run backup` diariamente (cron da hospedagem) e copiar `backups/` para outro local.
6. Configurar alertas nos logs da hospedagem para eventos `"level":"error"` e `"level":"security"`.
7. `npm run check` sem erros.

## Backups

- Criar: `npm run backup` (usa `VACUUM INTO`, funciona com o servidor rodando, e confere a integridade do arquivo).
- Restaurar:
  1. Pare o servidor.
  2. `npm run restore -- backups/wzy-AAAA-MM-DDTHH-MM-SS.sqlite`
  3. Inicie o servidor.
- A restauração é testada em `tests/features.test.js` ("backup e restauração").

## Consultar contatos que não chegaram por e-mail

Se o SMTP falhar duas vezes, o contato fica com `mail_status = 'failed'` e o log registra `mail.send_failed`. Para listar:

```powershell
node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync(process.env.DATABASE_PATH||'./data/wzy.sqlite',{readOnly:true});console.table(db.prepare(\"SELECT id, created_at, area FROM leads WHERE mail_status='failed'\").all())"
```

## Editar conteúdo

- Perguntas frequentes e chat: `src/site/content/faq.js` (uma fonte para os dois).
- Equipe: `src/site/content/equipe.js` (seção aparece quando houver itens).
- Textos das páginas: `src/site/pages.js`; textos legais: `src/site/pages-legal.js`.
- Ao mudar a Política de Privacidade, atualize `PRIVACY_VERSION` em `src/site/content/legal-version.js`.

## Estrutura

```
src/server/   servidor (app, config, banco, e-mail, validação, logs)
src/site/     gerador das páginas e conteúdo
src/client/   CSS e JavaScript do navegador
scripts/      backup, restauração, imagem de compartilhamento
tests/        testes automatizados (node:test)
docs/         plano e resposta a incidentes
```
