# Plano de resposta a incidentes de segurança e vazamento de dados (LGPD-11)

Modelo para adaptação pelo escritório. Revisar com o advogado responsável pela área de proteção de dados.

## Responsáveis

| Papel | Quem | Contato |
|---|---|---|
| Responsável pelo incidente (decide e comunica) | [preencher: sócio responsável] | [preencher] |
| Encarregado de dados (DPO) | valor de `DPO_NAME` | valor de `PRIVACY_EMAIL` |
| Responsável técnico (servidor, logs, backups) | [preencher] | [preencher] |

## O que conta como incidente

Acesso não autorizado ao servidor ou ao banco `wzy.sqlite`, vazamento de backup, envio de e-mail de contato a destinatário errado, credencial SMTP exposta, perda de dados sem backup.

## Passo a passo

1. **Conter (primeiras horas)**: tirar o servidor do ar ou bloquear o acesso afetado; trocar `SMTP_PASS` e qualquer credencial da hospedagem; preservar logs e uma cópia do banco para investigação (não apagar nada).
2. **Avaliar (até 24h)**: quais dados (nome, e-mail, telefone, mensagem), de quantas pessoas, período, se havia dados sensíveis nas mensagens. Usar os logs estruturados: eventos `security`, `rate_limit.blocked`, `api.origin_rejected`, `http.unhandled_error` e o `requestId`.
3. **Comunicar (até 3 dias úteis da ciência, quando houver risco ou dano relevante)**: à ANPD pelo formulário de comunicação de incidente no site da autoridade, e aos titulares afetados pelo canal que eles informaram.
4. **Corrigir e registrar**: aplicar a correção, registrar o incidente (data, causa, dados, decisões, comunicações) e guardar o registro por no mínimo 5 anos.

## Modelo de comunicado aos titulares

> Assunto: Comunicado sobre incidente de segurança envolvendo seus dados
>
> Olá, [nome]. Em [data], identificamos [descrição simples do que aconteceu]. Os dados possivelmente afetados são: [lista]. Já tomamos as seguintes medidas: [medidas]. Recomendamos que você [recomendações, ex.: desconfiar de mensagens em nome do escritório pedindo pagamentos]. Para dúvidas, fale com nosso encarregado de dados: [contato].
>
> [Nome do escritório]

## Logs disponíveis para investigação

O servidor grava logs em JSON (stdout/stderr) sem nome, e-mail, telefone, mensagem ou IP. Configure a hospedagem para reter esses logs por pelo menos 6 meses.
