# Site WZY Advogados

Site institucional do escritório: apresentação, áreas de atuação (Direito do Trabalho e Direito Civil), perguntas frequentes com chat de dúvidas, formulário de contato e páginas legais.

- Páginas geradas no build (HTML estático) e servidas por um servidor Node/Express.
- Formulário de contato grava no banco (Postgres/Supabase em produção, SQLite local no desenvolvimento) e avisa o escritório por e-mail (SMTP, opcional).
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
| `npm run images -- <pasta>` | Gera as fotos otimizadas (AVIF/WebP, 3 larguras) a partir dos originais na pasta indicada |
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
| `DATABASE_PATH` | não | Arquivo SQLite local, usado quando não há `DATABASE_URL` |
| `DATABASE_URL` | no Vercel | Postgres do Supabase com o papel `wzy_app` (ver "Publicar") |
| `LEAD_RETENTION_DAYS` | não | Prazo de guarda dos contatos (padrão 180) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `LEADS_INBOX` | opcional (todos ou nenhum) | Aviso por e-mail de novo contato. Sem SMTP, os contatos ficam só no banco |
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

### Vercel + Supabase (configuração atual)

- **Páginas**: geradas no build e servidas pela CDN do Vercel (`vercel.json` repete os cabeçalhos de segurança do servidor).
- **API** (`/api/contato`, `/api/vitals`): função em `api/index.js`, região `gru1` (São Paulo).
- **Banco**: Supabase na região `sa-east-1` (São Paulo). Migrações em `db/migrations/`. O schema `app` é privado (fora da API REST pública do Supabase), tem RLS ligado e é acessado só pelo papel `wzy_app`, com permissões mínimas.
- **Rotinas**: `pg_cron` no Supabase exclui contatos com mais de 180 dias (03:00 de Brasília) e limpa os contadores de limite de requisições.
- Cada push na branch `main` gera um deploy de produção; outras branches geram prévias (sem indexação no Google).

Para ativar o formulário (uma vez):

1. No Supabase, abra **SQL Editor** e rode, trocando a senha por uma forte gerada no seu gerenciador de senhas:
   ```sql
   alter role wzy_app with login password 'SENHA-FORTE-AQUI';
   ```
2. Em **Connect → Connection string → Transaction pooler**, copie a URL e troque o usuário `postgres.<ref>` por `wzy_app.<ref>` e a senha pela do passo 1.
3. No Vercel, em **Settings → Environment Variables**, crie `DATABASE_URL` (tipo Sensitive, ambientes Production e Preview) com essa URL. Opcional: as variáveis `SMTP_*` e `LEADS_INBOX` para receber avisos por e-mail, e `SITE_URL` quando tiver domínio próprio.
4. Faça um novo deploy (Deployments → Redeploy).

Enquanto `DATABASE_URL` não existir, o formulário mostra "temporariamente indisponível" em vez de quebrar.

### Com Docker (hospedagem própria com disco)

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

- **Supabase (produção)**: o plano gratuito não oferece backups para download. Exporte com `pg_dump` (usuário `postgres`) periodicamente, ou use o plano Pro (backups diários com 7 dias de retenção).
- **SQLite (local/Docker)**:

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
- Fotos: `src/site/content/imagens.js` (recorte, autor, origem). Para trocar uma foto, coloque o original na pasta de entrada com o nome indicado em `ORIGINAIS`, rode `npm run images -- <pasta>` e registre a licença em `LICENSES.md`. As fotos atuais são ilustrativas (Unsplash).
- Textos das páginas: `src/site/pages.js`; textos legais: `src/site/pages-legal.js`.
- Ao mudar a Política de Privacidade, atualize `PRIVACY_VERSION` em `src/site/content/legal-version.js`.

## Estrutura

```
api/          função serverless do Vercel
db/           migrações do Postgres (Supabase)
src/server/   servidor (app, config, banco SQLite e Postgres, e-mail, validação, logs)
src/site/     gerador das páginas e conteúdo
src/client/   CSS e JavaScript do navegador
scripts/      backup, restauração, imagem de compartilhamento
tests/        testes automatizados (node:test)
docs/         plano e resposta a incidentes
```
