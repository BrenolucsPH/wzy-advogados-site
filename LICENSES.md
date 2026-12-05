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

Não há fotos, logos de clientes ou parceiros (IP-02).

## Dependências de código

Contagem a partir do `package-lock.json` em 05/12/2026:

| Escopo | Licenças |
|---|---|
| Produção (88 pacotes, enviados ao servidor) | MIT (82), ISC (4), MIT-0 (1), BSD-3-Clause (1) |
| Desenvolvimento (não vão para produção) | MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, BlueOak-1.0.0, OFL-1.1 (fontes) |

Nenhuma dependência usa GPL, AGPL ou LGPL. Todas permitem uso comercial sem obrigar a abrir o código do site.

Principais pacotes de produção: express (MIT), helmet (MIT), express-rate-limit (MIT), compression (MIT), zod (MIT), nodemailer (MIT-0).
