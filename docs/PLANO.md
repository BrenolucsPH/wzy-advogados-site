# Plano do projeto — WZY Advogados

Documento escrito antes da implementação (fase de Planejamento).

## Objetivo

Site institucional que apresenta o escritório e recebe pedidos de contato de pessoas que procuram atendimento em Direito do Trabalho e Direito Civil.

## Telas (URLs legíveis, geradas no build)

| URL | Função | Ação principal |
|---|---|---|
| `/` | Apresentação: o que o escritório faz, áreas, como funciona o atendimento | Solicitar atendimento |
| `/quem-somos` | Forma de trabalho, princípios, equipe (quando informada) | Solicitar atendimento |
| `/direito-trabalhista` | O que a área cobre, documentos úteis, prazos gerais | Solicitar atendimento |
| `/direito-civil` | O que a área cobre, documentos úteis, prazos gerais | Solicitar atendimento |
| `/perguntas-frequentes` | Todas as perguntas comuns (mesma fonte do chat) | Solicitar atendimento |
| `/contato` | Formulário de contato + canais diretos | Enviar mensagem |
| `/politica-de-privacidade` | Política de Privacidade (modelo para revisão jurídica) | — |
| `/termos-de-uso` | Termos de Uso (modelo para revisão jurídica) | — |
| `/cookies` | Explica armazenamento local e permite mudar a escolha | Salvar preferências |
| `404` | Página não encontrada, com status HTTP 404 real | Voltar ao início |

Chat de perguntas comuns: painel acessível aberto por um botão fixo, com perguntas pré-definidas e busca local. Não usa IA, não envia o texto digitado a nenhum servidor.

## Modelo de dados

Tabela `leads` (SQLite embutido do Node, arquivo fora da pasta pública):

| Coluna | Tipo | Observação |
|---|---|---|
| id | TEXT (UUID) | chave primária |
| created_at | TEXT (ISO UTC) | indexada (rotina de expiração) |
| name | TEXT | até 120 caracteres |
| email | TEXT NULL | opcional se houver telefone |
| phone | TEXT NULL | só dígitos, com DDD |
| area | TEXT | lista fechada |
| message | TEXT | até 2000 caracteres |
| privacy_version | TEXT | versão da política aceita |
| privacy_ack_at | TEXT | data e hora do aceite |
| mail_status | TEXT | pending, sent, failed (fila de envio) |
| mail_attempts | INTEGER | tentativas de envio |

Tabela `vitals` não existe: métricas de desempenho são agregadas em log, sem identificar a pessoa.

## Dados pessoais coletados

| Campo | Finalidade | Obrigatório |
|---|---|---|
| Nome | Saber como chamar a pessoa no retorno | Sim |
| E-mail | Responder o contato | Um dos dois |
| Telefone/WhatsApp | Responder o contato | Um dos dois |
| Área do assunto | Encaminhar ao advogado da área | Sim |
| Mensagem | Entender o caso antes do retorno | Sim |
| Ciência da política | Registro do aceite (LGPD-02) | Sim |

Não coletamos CPF, endereço, data de nascimento, IP associado ao contato nem cookies de rastreamento.

## Stack

- Node.js 24 + Express 5 (um único servidor: páginas estáticas + 2 endpoints).
- Páginas geradas no build (SSG) por um script próprio, sem framework de front-end: o site é de conteúdo, então HTML pronto é o mais rápido e o mais simples de manter.
- SQLite nativo do Node (`node:sqlite`): sem serviço de banco externo, sem porta exposta.
- Nodemailer (SMTP) para avisar o escritório; envio em fila no próprio banco.
- Helmet (cabeçalhos), express-rate-limit, compression, zod (validação).
- Testes com `node:test`; lint com ESLint; tipos com `tsc --checkJs`.
