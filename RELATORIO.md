# Relatório final — Site WZY Advogados

Data: 05/12/2026 (atualizado com o deploy no Vercel + Supabase)

## 1. Resumo

Site institucional com 9 páginas + 404 (início, quem somos, Direito do Trabalho, Direito Civil, perguntas frequentes, contato, privacidade, termos, cookies), chat de perguntas comuns sem IA, formulário de contato com fila de e-mail e exclusão automática após 180 dias. Páginas geradas no build e servidas pela CDN do Vercel; API em função serverless em São Paulo; banco Postgres no Supabase em São Paulo (SQLite local no desenvolvimento). Lighthouse mobile: 100/100/100/100 nas páginas medidas; 55 testes automatizados passando. Fotos ilustrativas gratuitas (Unsplash) no início, quem somos e páginas das áreas. Publicado em https://wzy-advogados-site.vercel.app
Ficou de fora ou depende de você: definir a senha do banco e a variável `DATABASE_URL` (sem isso o formulário fica indisponível), dados reais do escritório (OAB, CNPJ, razão social, equipe), revisão jurídica dos textos, DNS/SMTP e a varredura com gitleaks (Docker estava desligado; feita varredura por padrões em todo o histórico, sem achados).

## 2. Tabela de conformidade

Legenda de evidências: `npm test` roda `tests/*.test.js`; "Lighthouse" = relatórios em `.lighthouse/` (não versionados).

### Design (DES)

| Código | Status | Evidência | Observação |
|---|---|---|---|
| DES-01 | Atendida | `src/client/styles.css` (tokens) | Só cores sólidas, nenhum gradiente |
| DES-02 | Atendida | `styles.css` `--n-900: #14171b` | Fundo escuro suave (não preto), um destaque (dourado). Contraste: seção A11Y-01 |
| DES-03 | Atendida | `styles.css` (sem `backdrop-filter`) | Cards com fundo sólido e borda 1px |
| DES-04 | Atendida | `styles.css` `.chat-launcher`, `.chat`, `.consent` | Sombras com blur 8px e opacidade 12%; demais elementos sem sombra |
| DES-05 | Atendida | `src/site/pages.js` | Nenhum eyebrow |
| DES-06 | Atendida | revisão visual | Nenhuma tag "ao vivo". O pulso do skeleton é só estado de carregamento |
| DES-07 | Atendida | revisão visual | Sem chips |
| DES-08 | Não se aplica | — | Site sem KPIs |
| DES-09 | Não se aplica | — | Sem indicadores de variação |
| DES-10 | Atendida | revisão do HTML gerado | Nenhum emoji |
| DES-11 | Atendida | `layout.js` (botão "Dúvidas frequentes") | Sem ícone de brilho; o chat não usa IA |
| DES-12 a DES-15 | Não se aplica | — | Site sem gráficos |
| DES-16 | Atendida | `pages.js` | Título da home vai direto ao serviço |
| DES-17 | Atendida | `styles.css`, `scripts/og.js` | Removida faixa dourada lateral que havia na imagem de compartilhamento |
| DES-18 | Atendida | `layout.js` `NAV` | Menu no topo, 5 itens, todos levam a páginas prontas |
| DES-19 | Atendida | teste "links internos apontam para páginas existentes" | Telefone/WhatsApp/e-mail só aparecem se configurados: nenhum link morto |
| DES-20 | Atendida | revisão de conteúdo | Sem blocos de "insight" |
| DES-21 | Atendida | `styles.css` `:root` | Marca `#1b2533`, destaque `#d4b06a`, 9 neutros, 3 semânticas usadas só para erro/aviso/sucesso |
| DES-22 | Atendida | `styles.css` | 2 famílias (Source Serif 4, IBM Plex Sans), 5 tamanhos, corpo 18px |
| DES-23 | Atendida | `styles.css` `--s-*`, `--radius`, `.icon` | Espaçamento múltiplo de 4, raio único de 6px (os números dos passos são círculos por forma, não por raio), ícones lineares 1,5px |
| DES-24 | Atendida | `content/faq.js`, `content/equipe.js` | Sem lorem ipsum; equipe vazia não é exibida; respostas com base legal real |
| DES-25 | Atendida | — | Não há modo claro/escuro alternável. O tema escuro é a identidade pedida na marca |
| DES-26 | Atendida | screenshots em 360, 768 e 1280px | Revisão tela por tela; nenhum elemento decorativo sem função restou |

### UX

| Código | Status | Evidência | Observação |
|---|---|---|---|
| UX-01 | Atendida | `layout.js` | 5 itens no menu, uma ação primária (Contato/Solicitar atendimento) |
| UX-02 | Atendida | `pages.js`, `chat.js` `MAX_OPTIONS = 5` | Listas com até 7 itens; telefone exibido como (11) 91234-5678 |
| UX-03 | Atendida | `layout.js` | "Quem somos" no início, "Contato" (CTA) no fim do menu |
| UX-04 | Atendida | `styles.css` `.btn-primary` | Só o CTA usa fundo dourado |
| UX-05 | Atendida | `styles.css` (min-height 44/48px); Lighthouse "tap targets" ok | Botão do chat no canto inferior (zona do polegar) |
| UX-06 | Atendida | `layout.js` | Logo no topo à esquerda leva à home; ícones padrão (menu, fechar) |
| UX-07 | Atendida | `pages.js` (atributos `autocomplete`, `inputmode`) | Busca por CEP não se aplica: o site não pede endereço |
| UX-08 | Atendida | `validation.js` `normalizeBrPhone`; teste "telefone aceita vários formatos" | Espaços extras removidos; e-mail em minúsculas |
| UX-09 | Atendida | revisão visual | Uma tarefa por tela; hierarquia clara |
| UX-10 | Atendida | formulário com 5 campos + aceite | CPF, endereço e assunto livre removidos |
| UX-11 | Atendida | `styles.css` `.field` | Rótulo junto do campo, grupos com espaçamento maior |
| UX-12 | Atendida | `styles.css` | Botões, links e cards com aparência por função |
| UX-13 | Atendida | `styles.css` `.steps` | Etapas do atendimento ligadas por linha comum |
| UX-14 | Atendida | `chat.js` (skeleton), `contact.js` ("Enviando…"), `@media (prefers-reduced-motion)` | Chat carrega ao clicar; feedback imediato |
| UX-15 | Atendida | `pages.js` bloco `data-contact-success` | Tela final de sucesso com próximos passos |
| UX-16 | Atendida | "Leva cerca de 2 minutos"; rascunho automático em `contact.js` | |
| UX-17 | Atendida | `contact.js` (rascunho na aba: "Recuperamos o que você já tinha digitado") | Lembretes por e-mail não se aplicam: sem consentimento de marketing |
| UX-18 | Atendida | `contact.js` `updateProgress` ("Faltam 3 itens para enviar") | |
| UX-19 | Atendida | `contact.js`, `validation.js`, página 404 | Validação em tempo real, mensagens que dizem como corrigir; o site não tem ações destrutivas |
| UX-20 | Atendida | `chat.js` (carregando, vazio, erro, sucesso); `contact.js` `focusFirstError` | Formulário: carregando, erro e sucesso; foco vai ao primeiro campo com erro |

### Performance (PERF)

| Código | Status | Evidência | Observação |
|---|---|---|---|
| PERF-01 | Atendida | `scripts/images.js`, `src/site/foto.js`; teste "fotos: auto-hospedadas, leves..." | 4 fotos em AVIF com WebP de reserva, 3 larguras (480/800/1200) e `srcset`/`sizes`; maior arquivo 63 KB (AVIF) / 86 KB (WebP); sem metadados EXIF. `og.png` continua PNG porque redes sociais não aceitam AVIF |
| PERF-02 | Atendida | `foto.js`; teste de fotos; Lighthouse CLS 0 | `width`/`height` em toda foto (sem salto de layout); `loading="lazy"` abaixo da dobra e `fetchpriority="high"` na foto do topo |
| PERF-03 | Atendida | `chat.js` debounce 300ms | Busca é local (sem requisição a cancelar) |
| PERF-04 | Não se aplica | — | Não há ação de baixo risco que dependa do servidor. O envio do formulário não é otimista de propósito: a pessoa precisa saber se a mensagem chegou |
| PERF-05 | Atendida | `main.js` (imports dinâmicos), `build.js` | Chat, formulário, cookies e medição em arquivos separados; medição só após consentimento |
| PERF-06 | Atendida | `src/site/build.js` | Todas as páginas são HTML gerado no build |
| PERF-07 | Não se aplica | — | Maior lista: 14 perguntas |
| PERF-08 | Atendida | `build.js`, `styles.css` `@font-face` | Fontes no próprio domínio, 3 arquivos, `font-display: swap`, preload de 2 |
| PERF-09 | Atendida | `chat.js` `loadFaqs` (memorizado) | Única chamada de leitura; não há chamadas paralelas a fazer |
| PERF-10 | Não se aplica | — | Sem IA |
| PERF-11 | Atendida | `package.json` | 6 dependências de produção; Lighthouse só em desenvolvimento |
| PERF-12 | Não se aplica | — | Nenhum endpoint lista dados |
| PERF-13 | Não se aplica | — | Sem consultas com relacionamentos |
| PERF-14 | Atendida | `src/server/db.js`, `src/server/db-postgres.js` | Colunas explícitas em todas as consultas |
| PERF-15 | Atendida | `EXPLAIN QUERY PLAN` (SQLite): `SEARCH leads USING INDEX idx_leads_created_at` e `idx_leads_mail_status`; mesmos índices em `db/migrations/001_init.sql` | Com a tabela vazia, o Postgres prefere varredura sequencial; o ganho do índice aparece com volume |
| PERF-16 | Atendida | `db-postgres.js` (pooler do Supabase em modo transação, máx. 3 conexões por instância, `prepare: false`) | Local: uma conexão SQLite reutilizada |
| PERF-17 | Atendida | `mailer.js` (timeouts 8–10s), `processMailQueue` (máx. 2 tentativas); `chat.js` timeout 8s | Teste "falha do provedor" |
| PERF-18 | Atendida | `mailer.js` fila no banco; `api/index.js` com `waitUntil` | Resposta ao visitante não espera o e-mail |
| PERF-19 | Não se aplica | — | Nenhuma consulta lenta medida |
| PERF-20 | Atendida | teste "compressão ativa" | gzip/brotli via `compression` |
| PERF-21 | Atendida | teste "assets com cache longo" | Hash no nome + `immutable` por 1 ano |
| PERF-22 | Atendida | `vercel.json` (`outputDirectory: dist/public`) | Páginas e arquivos estáticos servidos pela CDN do Vercel |
| PERF-23 | Atendida | `vercel.json` `regions: ["gru1"]`; Supabase `sa-east-1` | Função e banco em São Paulo |
| PERF-24 | Atendida | Vercel Functions | A plataforma escala as instâncias sozinha; limite de requisições compartilhado no Postgres |
| PERF-25 | Atendida | `src/client/vitals.js`, `POST /api/vitals`, log `web_vitals` | Medição real (LCP, INP, CLS, FCP, TTFB) só com consentimento; painel/alerta depende da plataforma de logs |
| PERF-26 | Atendida | seção 5 | INP não é medível em laboratório; TBT 0 ms como indicador. INP real virá de PERF-25 |
| PERF-27 | Parcial | `app.js` (`requestId` em todos os logs) | OpenTelemetry não incluído: o back-end tem 2 endpoints que fazem um INSERT local. Proposta: adicionar `@opentelemetry/sdk-node` se surgirem integrações externas |
| PERF-28 | Atendida | Lighthouse com 400ms RTT, 400 kbps, CPU 6x: LCP 2,0s | Celular emulado (360px). Não testado em aparelho físico |

### Segurança (SEG)

| Código | Status | Evidência | Observação |
|---|---|---|---|
| SEG-01 a SEG-05 | Não se aplica | teste "não existem rotas de admin, login ou upload" | Sem login, senhas, admin ou sessão |
| SEG-06 | Atendida | testes de CSRF (sem Origin, Origin de outro site, text/plain) | Origin obrigatório + `application/json`; o site não usa cookies |
| SEG-07 | Não se aplica | — | Nenhum endpoint lê ou altera dados por ID |
| SEG-08 | Parcial | `db/migrations/001_init.sql`; consulta no Supabase: RLS ligado nas 3 tabelas, `anon`/`authenticated` sem acesso ao schema `app`; consultor de segurança do Supabase: 0 alertas; `tests/postgres.test.js` (papel `wzy_app` não consegue DROP, CREATE nem alterar colunas fora da fila) | Schema privado + RLS + papel mínimo. Falta backup: o plano gratuito do Supabase não oferece backup para download (ver EXT-02) |
| SEG-09 | Atendida | testes "SQL injection" | Todas as consultas preparadas com parâmetros |
| SEG-10 | Atendida | `validation.js` (zod `.strict()`); teste "tipos errados" | Tipo, tamanho, formato e lista fechada |
| SEG-11 | Atendida | `layout.js` `esc`, `chat.js` `textContent`, CSP sem `unsafe-inline`; teste "escape de HTML" | E-mail ao escritório só em texto puro |
| SEG-12 | Não se aplica | teste "sem rotas de upload" | Não há envio de arquivos |
| SEG-13 | Não se aplica | — | Sem preços ou pagamentos |
| SEG-14 | Atendida | revisão de `src/client` | Nenhuma chave no navegador; SMTP só no servidor |
| SEG-15 | Atendida | `config.js`; teste "produção sem SMTP… não inicia" | `.env` no `.gitignore`; `.env.example` sem valores |
| SEG-16 | Parcial | varredura por padrões em todo o histórico (`git log -p --all`) e por nomes de arquivo (`.env`, `.sqlite`, `.pem`, `.key`): 0 achados | gitleaks não rodou (Docker desligado). Rodar quando possível (seção 7) |
| SEG-17 | Atendida | — | Nenhuma chave foi criada ou exposta. Chaves que você vai criar: seção 7 |
| SEG-18 | Atendida | `app.js` error handler; teste "JSON malformado… sem detalhes internos" | |
| SEG-19 | Atendida | `tests/production.test.js` | HTTP → HTTPS 301, HSTS 1 ano. TLS em si é da hospedagem |
| SEG-20 | Atendida | teste "sem CORS liberado" | Nenhum cabeçalho `Access-Control-*` |
| SEG-21 | Atendida | teste "cabeçalhos de segurança presentes" | CSP, nosniff, Referrer-Policy, Permissions-Policy, `frame-ancestors 'none'`, HSTS |
| SEG-22 | Atendida | testes "6º envio bloqueado", "bloqueio progressivo" e "limite compartilhado" (Postgres) | 5 envios aceitos/15 min; 10 erros/hora bloqueiam por 1h; vitals 20/min. No Vercel o contador fica no Postgres e vale para todas as instâncias; guarda só um HMAC do IP |
| SEG-23 | Parcial | `logger.js`; testes de logs | Eventos `security` registrados sem dados pessoais. Alerta precisa ser configurado na hospedagem |
| SEG-24 | Atendida | `npm audit`: 0 vulnerabilidades; `package-lock.json` | |
| SEG-25 | Atendida | teste "arquivos sensíveis não são servidos"; `curl` no site publicado | `.env`, `.git`, código, banco, source maps, listagem de diretório: todos 404 (local e no Vercel) |
| SEG-26 | Atendida | seção 3 | |
| SEG-27 | Atendida | seção 3 | |

### LGPD

| Código | Status | Evidência | Observação |
|---|---|---|---|
| LGPD-01 | Atendida | `/politica-de-privacidade`, `/termos-de-uso`; links no rodapé e no formulário | Modelos: precisam de revisão jurídica |
| LGPD-02 | Atendida | checkbox desmarcado; colunas `privacy_version`, `privacy_ack_at`, `id`; teste "registro de aceite" | Sem contas de usuário: o identificador é o protocolo do contato |
| LGPD-03 | Atendida | banner com "Recusar" e "Aceitar" no mesmo estilo; `/cookies` por categoria; link no rodapé | |
| LGPD-04 | Atendida | `main.js` (vitals só após aceite) | Nenhum rastreador de terceiros no site |
| LGPD-05 | Não se aplica | — | Não há comunicação de marketing |
| LGPD-06 | Não se aplica | — | Idem |
| LGPD-07 | Atendida | `docs/PLANO.md`, seção 4 | Cada campo tem finalidade |
| LGPD-08 | Atendida | `pg_cron` diário no Supabase (`wzy-purge-leads`); exclusão também após cada envio; testes "prazo de guarda" (SQLite e Postgres) | |
| LGPD-09 | Atendida | assunto "Meus dados pessoais (LGPD)" no formulário + e-mail do encarregado | Atendimento manual em até 15 dias, descrito na política |
| LGPD-10 | Atendida | política de privacidade | Canal específico existe; preencha `DPO_NAME` e `PRIVACY_EMAIL` |
| LGPD-11 | Atendida | `docs/INCIDENTES.md` | Preencher os responsáveis |
| LGPD-12 | Atendida | declaração de 18+ no aceite; política | O site não coleta dados de crianças |
| LGPD-13 | Atendida | política, seção "Com quem compartilhamos" | Banco e função em São Paulo. O Vercel é uma empresa dos EUA e seus logs podem ser processados fora do Brasil; a política já informa a transferência |

### Consumidor (CDC)

| Código | Status | Evidência | Observação |
|---|---|---|---|
| CDC-01 | Não se aplica | — | Sem venda. Mesmo assim o rodapé mostra razão social, CNPJ e registro OAB quando preenchidos (exigência da publicidade da advocacia) |
| CDC-02 a CDC-06 | Não se aplica | — | Sem venda, assinatura ou promoção |
| CDC-07 | Atendida | — | Nenhum depoimento ou avaliação exibido |

### Propriedade intelectual (IP)

| Código | Status | Evidência | Observação |
|---|---|---|---|
| IP-01 | Atendida | `LICENSES.md`, `src/site/content/imagens.js` | Fontes OFL; ícones próprios; 4 fotos sob a Licença Unsplash (uso comercial gratuito, sem crédito obrigatório), com autor e link de origem registrados. Conferido na página de cada foto que não são Unsplash+ (pagas) |
| IP-02 | Atendida | revisão das fotos; aviso no rodapé | Nenhum logo de terceiros. Fotos sem marcas visíveis e sem rostos identificáveis; o rodapé informa que são ilustrativas e não retratam equipe, escritório ou clientes |
| IP-03 | Atendida | `LICENSES.md` (contagem do lockfile) | Sem GPL/AGPL/LGPL |

### Acessibilidade (A11Y)

| Código | Status | Evidência | Observação |
|---|---|---|---|
| A11Y-01 | Atendida | cálculo de contraste + Lighthouse 100 | Texto 13,19:1; secundário 9,41:1; apoio 5,96:1; botão 8,75:1; erro 7,69:1. Borda dos campos estava 2,84:1 e foi corrigida para 5,96:1 |
| A11Y-02 | Atendida | ícones `aria-hidden`; `og:image:alt`; fotos com `alt=""` | As fotos são decorativas (não trazem informação), por isso `alt=""` para leitores de tela as ignorarem. Descrição de cada uma fica em `imagens.js` caso alguma passe a ser informativa |
| A11Y-03 | Atendida | teste manual (Tab → "Pular para o conteúdo"); `:focus-visible`; `<dialog>` fecha com Esc | |
| A11Y-04 | Atendida | testes "único H1, lang pt-BR" e "todos os campos têm rótulo"; `role="alert"` e `aria-invalid` | |
| A11Y-05 | Atendida | erros com texto "Erro:" além da cor; `prefers-reduced-motion` | |

### Extras (EXT)

| Código | Status | Evidência | Observação |
|---|---|---|---|
| EXT-01 | Atendida | `npm run check`: lint ok, tipos ok, 55 testes ok (7 contra Postgres real embutido) | Fluxos: formulário, exclusão por prazo, backup. Cadastro, login e pagamento não existem |
| EXT-02 | Parcial | `scripts/backup.js`, teste "backup e restauração" (SQLite) | No Supabase gratuito não há backup para download: exporte com `pg_dump` ou contrate o plano Pro (backup diário). Restauração do Postgres não testada |
| EXT-03 | Atendida | `config.js`, `.env.example`, README "Ambientes" | Produção = branch `main`; prévias do Vercel = homologação, sem indexação |
| EXT-04 | Atendida | screenshots 360/768/1280; `scrollWidth <= innerWidth` | |
| EXT-05 | Atendida | testes de páginas; `sitemap.xml`, `robots.txt`, Open Graph; teste 404; `curl` no site publicado: `/a/b/c`, `/.env`, `/package.json` → 404 | Lighthouse SEO 100 no build de produção e no site publicado |
| EXT-06 | Atendida | `toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })`; validação de telefone | CPF, CNPJ, CEP e moeda não são coletados nem exibidos |
| EXT-07 | Parcial | seção 7 | O site envia e-mail ao escritório; DNS é com você |
| EXT-08 | Parcial | `logger.js` | Logs estruturados sem dados pessoais; rastreamento de erros com alerta depende da plataforma (ou Sentry, a seu critério) |
| EXT-09 | Atendida | fila de e-mail; erro e "tentar de novo" no chat; mensagens claras no formulário | Sem mapa, pagamento ou IA |
| EXT-10 | Não se aplica | — | O chat não usa IA |
| EXT-11 | Atendida | `README.md`, `.env.example`, `LICENSES.md` | |
| EXT-12 | Atendida | `git log`: 5 commits por assunto (estrutura, servidor, páginas, testes, documentação); `.gitignore`; histórico sem segredos | |

## 3. Relatório de falhas de segurança (SEG-26 e SEG-27)

Todos os testes estão em `tests/security.test.js` e `tests/production.test.js`.

| Tentativa | Resultado | Evidência | Severidade se falhasse | Correção / status |
|---|---|---|---|---|
| SQL injection no nome (`Robert'); DROP TABLE leads;--`) | Passou (422, tabela intacta) | teste "SQL injection no nome" | Crítica | — |
| SQL injection na mensagem | Passou (gravado como texto literal) | teste "SQL injection na mensagem" | Crítica | — |
| Script (`<script>alert(1)</script>`) no nome | Passou (422) | teste "script no nome" | Alta | — |
| XSS armazenado via mensagem | Passou (nunca renderizada em HTML; e-mail só texto; CSP bloqueia inline) | testes "e-mail… só texto", "sem inline (CSP)" | Alta | — |
| POST sem Origin (CSRF) | Passou (403) | teste | Média | — |
| POST com Origin de outro site | Passou (403) | teste | Média | — |
| Form HTML de outro site (text/plain) | Passou (415) | teste | Média | — |
| Campos extras (`role: admin`, `price: 0`) | Passou (422) | teste | Média | — |
| JSON malformado | Passou (400, sem stack trace) | teste | Baixa | — |
| Corpo de 50 KB | Passou (413) | teste | Média | — |
| Força bruta: 6 envios em 15 min | Passou (429) | teste | Média | — |
| Robô errando 10 vezes | Passou (bloqueio de 1h) | teste | Média | Ajuste durante os testes: o limite geral passou a contar só envios aceitos, para não punir quem corrige um campo |
| Acessar `/.env`, `/.git/config`, código, banco, `../` codificado | Passou (404) | teste | Crítica | — |
| Listagem de diretório e source maps | Passou (404, sem `sourceMappingURL`) | teste | Baixa | — |
| Rotas de admin, login, upload | Não se aplica (não existem; 404) | teste | — | — |
| Acessar dados de outro usuário trocando ID | Não se aplica (nenhum endpoint lê dados) | — | — | — |
| Subir arquivo não permitido | Não se aplica (sem upload) | — | — | — |
| Alterar preço na requisição | Não se aplica (sem pagamento) | — | — | — |
| HTTP em produção | Passou (301 para HTTPS + HSTS) | `production.test.js` | Alta | — |
| Dados pessoais nos logs | Passou (nome, e-mail, telefone e mensagem ausentes) | teste de logs | Alta | — |
| Contraste da borda dos campos | Falhou (2,84:1) | cálculo de contraste | Baixa (acessibilidade) | Corrigido para 5,96:1 |
| Endereço inexistente no Vercel (`/nao-existe`, `/.env`) | Falhou (200 com a página inicial; nenhum arquivo vazou) | `curl` no site publicado | Média (SEO e EXT-05) | Corrigido com a função `api/nao-encontrado.js` e regra final no `vercel.json`: agora 404 real. Teste "regra final não captura páginas, arquivos nem a API" |
| Formulário continuava visível após sucesso | Falhou (`display:grid` anulava `hidden`) | teste no navegador | Baixa (UX) | Corrigido com `[hidden] { display: none !important }` |

Nenhuma falha crítica ou alta em aberto.

## 4. Mapa de dados pessoais

| Campo | Finalidade | Base legal (LGPD) | Prazo de guarda | Onde fica |
|---|---|---|---|---|
| Nome | Chamar a pessoa no retorno | Art. 7º, V (procedimentos preliminares a contrato, a pedido do titular) | 180 dias, exclusão automática | Postgres no Supabase, São Paulo (`app.leads.name`), e e-mail enviado ao escritório |
| E-mail | Responder | Art. 7º, V | 180 dias | `leads.email` + e-mail ao escritório |
| Telefone | Responder | Art. 7º, V | 180 dias | `leads.phone` + e-mail ao escritório |
| Assunto | Encaminhar à área | Art. 7º, V | 180 dias | `leads.area` |
| Mensagem | Entender o caso | Art. 7º, V | 180 dias | `leads.message` + e-mail ao escritório |
| Versão e data do aceite | Prova de ciência da política | Art. 7º, II (obrigação de demonstrar, art. 6º, X) | 180 dias | `leads.privacy_version`, `leads.privacy_ack_at` |
| Rascunho do formulário | Não perder o que foi digitado | Legítimo interesse do titular; só no navegador | Até enviar ou fechar a aba | `sessionStorage` do navegador |
| Escolha de consentimento | Lembrar a escolha | Art. 7º, II | Até a pessoa mudar | `localStorage` do navegador |
| Métricas de desempenho | Melhorar a velocidade | Art. 7º, I (consentimento) | Retenção de logs da hospedagem | Logs do servidor (sem IP, sem identificador) |

Observação: os e-mails enviados ao escritório ficam na caixa do escritório e não são apagados pela rotina do site. Defina internamente o mesmo prazo de 180 dias para essa caixa.

## 5. Medições de performance

Ferramenta: Lighthouse 13.7.0, modo celular (Moto G Power emulado), limitação simulada padrão (150ms RTT, ~1,6 Mbps, CPU 4x), servidor local.

| Página | Medição | Perf. | A11y | Boas práticas | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| Início | Antes (build de desenvolvimento) | 100 | 100 | 100 | 66 | 0,8s | 0 | 0ms |
| Início | Depois (build de produção) | 100 | 100 | 100 | 100 | 0,8s | 0 | 0ms |
| Contato | Depois | 100 | 100 | 100 | 100 | 0,8s | 0 | 0ms |
| Quem somos | Depois | 100 | 100 | 100 | 100 | 0,8s | 0 | 0ms |
| Direito Civil | Depois | 100 | 100 | 100 | 100 | 0,8s | 0 | 0ms |
| Perguntas frequentes | Depois | 100 | 100 | 100 | 100 | 0,8s | 0 | 0ms |
| Política de Privacidade | Depois | 100 | 100 | 100 | 100 | 0,8s | 0 | 0ms |
| Início, rede lenta (400ms RTT, 400 kbps, CPU 6x) | Depois | 98 | — | — | — | 2,0s | 0 | — |
| Início, publicado no Vercel (https://wzy-advogados-site.vercel.app) | Produção | 100 | 100 | 100 | 100 | 1,1s | 0 | 0ms |
| Contato, publicado no Vercel | Produção | 100 | 100 | 100 | 100 | 0,9s | 0 | 0ms |
| Perguntas frequentes, publicado no Vercel | Produção | 100 | 100 | 100 | 100 | 0,9s | 0 | 0ms |
| Início, com fotos (local, build de desenvolvimento) | Depois das fotos | 100 | 100 | 100 | 69* | 0,8s | 0 | — |
| Direito Civil, com fotos (local) | Depois das fotos | 100 | 100 | 100 | 69* | 1,2s | 0 | — |
| Quem somos, com fotos (local) | Depois das fotos | 100 | 100 | 100 | 69* | 0,8s | 0 | — |
| Início, com fotos, publicado no Vercel | Produção | 100 | 100 | 100 | 100 | 1,1s | 0 | 0ms |
| Direito Civil, com fotos, publicado no Vercel | Produção | 100 | 100 | 100 | 100 | 1,1s | 0 | 0ms |
| Quem somos, com fotos, publicado no Vercel | Produção | 100 | 100 | 100 | 100 | 0,9s | 0 | 0ms |

O SEO 66 "antes" era o `robots.txt` de desenvolvimento, que bloqueia indexação de propósito. Não houve otimização de velocidade a fazer: a primeira medição já ficou dentro das metas, então nenhuma infraestrutura extra foi adicionada. Peso total da home: 86 KiB sem fotos e 148 KiB com fotos localmente e 140 KiB no site publicado (o celular recebe as versões de 480–800px). *SEO 69 local = `robots.txt` de desenvolvimento, mesmo motivo do 66 "antes". INP não é medido em laboratório; ele virá da medição real (PERF-25) após a publicação.

## 6. Suposições

1. O chat "com perguntas comuns" é de respostas pré-definidas, sem IA (mais simples, sem custo, sem enviar dados a terceiros).
2. O escritório atende pessoas e empresas; as listas de serviços de cada área são as usuais de escritórios trabalhistas e cíveis e devem ser confirmadas por vocês.
3. Prazo de guarda de 180 dias para contatos que não viram clientes.
4. O formulário é para maiores de 18 anos.
5. Nenhum dado real do escritório foi informado (OAB, CNPJ, endereço, telefone, equipe): os campos ficam ocultos até serem preenchidos.
6. Hospedagem recomendada no Brasil (região São Paulo) com disco persistente; não contratei nem publiquei nada.
7. O tema escuro é a identidade visual pedida, não um "modo escuro" opcional.
8. As fotos são de banco de imagens gratuito (Unsplash) e servem só para ilustrar. Quando houver fotos reais do escritório e da equipe (com autorização de uso de imagem de cada pessoa), troque-as pelos mesmos nomes em `src/site/content/imagens.js` e rode `npm run images`.

## 7. O que você precisa fazer

1. **Revisão jurídica**: Política de Privacidade, Termos de Uso, perguntas frequentes e textos das áreas. Conferir também as regras de publicidade da OAB (Provimento 205/2021): o site evita promessa de resultado e menção a preços, mas a revisão é de vocês.
2. **Dados do escritório** no `.env` de produção: `FIRM_LEGAL_NAME`, `FIRM_CNPJ`, `FIRM_OAB_REGISTRATION` (exigido na publicidade), `FIRM_ADDRESS`, `FIRM_PHONE`, `FIRM_WHATSAPP`, `FIRM_EMAIL`, `FIRM_HOURS`, `DPO_NAME`, `PRIVACY_EMAIL`. Equipe em `src/site/content/equipe.js`. Responsáveis em `docs/INCIDENTES.md`.
3. **Chaves a criar** (nenhuma existe ainda, nenhuma foi exposta): usuário e senha SMTP de produção e outro par para homologação. Guarde só nas variáveis de ambiente da hospedagem.
4. **DNS do domínio** (EXT-07), conforme o provedor de e-mail escolhido:
   - SPF: registro TXT `v=spf1 include:<provedor> -all`
   - DKIM: registro(s) CNAME/TXT fornecidos pelo provedor
   - DMARC: TXT em `_dmarc.seudominio.com.br` começando com `v=DMARC1; p=none; rua=mailto:<sua-caixa>` e, depois de 2 a 4 semanas sem problemas, `p=quarantine`
5. **Hospedagem**: `TRUST_PROXY=1`, `SITE_URL` com https, disco persistente para `/data`, CDN na frente, retenção de logs de 6 meses, alertas para `"level":"error"` e `"level":"security"`, agendamento diário de `npm run backup` com cópia para outro local.
6. **Ativar o formulário em produção**: definir a senha do papel `wzy_app` e criar `DATABASE_URL` no Vercel (passo a passo no README, seção "Publicar"). Opcional: variáveis SMTP para avisos por e-mail. Backup do Supabase: `pg_dump` periódico ou plano Pro.
7. **Gitleaks**: com o Docker Desktop aberto, rode `docker run --rm -v "${PWD}:/repo" zricethezav/gitleaks:latest git /repo` para confirmar a varredura de segredos do histórico.
8. Teste de invasão contratado não é necessário: o site não tem pagamento nem login.
9. Depois de publicar, rode o Lighthouse no domínio real e acompanhe os eventos `web_vitals` nos logs.
