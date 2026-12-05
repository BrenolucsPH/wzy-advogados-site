# Licenças de terceiros (IP-01, IP-03)

## Fontes (distribuídas com o site)

| Recurso | Origem | Licença | Uso comercial | Atribuição |
|---|---|---|---|---|
| Source Serif 4 (peso 600, subconjunto latino) | Pacote npm `@fontsource/source-serif-4` (Adobe) | SIL Open Font License 1.1 | Permitido | Este arquivo cumpre o aviso; a fonte não pode ser vendida isoladamente |
| IBM Plex Sans (pesos 400 e 600, subconjunto latino) | Pacote npm `@fontsource/ibm-plex-sans` (IBM) | SIL Open Font License 1.1 | Permitido | Idem |

## Imagens e ícones

| Recurso | Origem | Licença |
|---|---|---|
| Ícones (menu, fechar, chat, seta) | Desenhados para este projeto (SVG inline) | Do escritório |
| `favicon.svg` | Desenhado para este projeto | Do escritório |
| `og.png` (imagem de compartilhamento) | Gerada por `npm run og` com as fontes acima | Do escritório |

### Fotos (banco de imagens gratuito)

Todas sob a [Licença Unsplash](https://unsplash.com/license): uso comercial gratuito, sem exigência de crédito; não pode ser revendida isoladamente nem usada para criar um serviço concorrente de fotos. Conferido em 05/12/2026 que nenhuma é Unsplash+ (licença paga). O crédito abaixo é cortesia.

| Arquivo (`src/site/static/img/`) | Onde aparece | Autor | Origem |
|---|---|---|---|
| `biblioteca-*` | Início (topo) | Nasser Eledroos | https://unsplash.com/photos/456Ct_hXg7U |
| `reuniao-*` | Quem somos | Dylan Gillis | https://unsplash.com/photos/KdeqA3aTnBY |
| `trabalho-*` | Início (cartão) e Direito do Trabalho | Jon Tyson | https://unsplash.com/photos/kR4K8nJ9JRc |
| `contrato-*` | Início (cartão) e Direito Civil | Jakub Żerdzicki | https://unsplash.com/photos/QI6NLgN5XnM |

As fotos são ilustrativas: não retratam a equipe, o escritório nem clientes (o rodapé do site avisa). Não há logos de clientes ou parceiros (IP-02).

## Dependências de código

Contagem a partir do `package-lock.json` em 05/12/2026:

| Escopo | Licenças |
|---|---|
| Produção (113 pacotes, enviados ao servidor) | MIT (98), ISC (7), Apache-2.0 (5), MIT-0 (1), Unlicense (1), BSD-3-Clause (1) |
| Desenvolvimento (não vão para produção) | sharp (Apache-2.0, só para gerar as fotos), MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, BlueOak-1.0.0, OFL-1.1 (fontes), MPL-2.0 (1), MIT OR CC0-1.0 (1) |

Nenhuma dependência usa GPL, AGPL ou LGPL. O único copyleft é um pacote MPL-2.0 usado pelo Lighthouse (só medição local): ele não é distribuído com o site e a MPL só obrigaria a publicar alterações feitas nesse próprio pacote.

Principais pacotes de produção: express (MIT), helmet (MIT), express-rate-limit (MIT), compression (MIT), zod (MIT), nodemailer (MIT-0), postgres (Unlicense, domínio público), @vercel/functions (Apache-2.0).

Testes: @electric-sql/pglite e @electric-sql/pglite-socket (Apache-2.0) rodam um Postgres embutido para testar o banco de produção.
