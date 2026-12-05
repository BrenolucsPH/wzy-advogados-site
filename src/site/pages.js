import { esc, icon } from './layout.js';
import { faqs, GRUPOS } from './content/faq.js';
import { equipe } from './content/equipe.js';
import { AREAS } from '../server/validation.js';
import { foto } from './foto.js';

/** @typedef {import('./config.js').SiteConfig} SiteConfig */

/** @param {SiteConfig} site */
export function faqList(site) {
  return faqs.map((f) => ({
    ...f,
    resposta: f.resposta.replace('180 dias', `${site.retentionDays} dias`),
  }));
}

/** @param {Array<{pergunta: string, resposta: string, id: string}>} items */
function faqDetails(items) {
  return `<div class="faq-list">${items
    .map(
      (f) =>
        `<details class="faq-item" id="${esc(f.id)}"><summary>${esc(f.pergunta)}</summary><p>${esc(f.resposta)}</p></details>`,
    )
    .join('')}</div>`;
}

/** Bloco final de chamada para contato, repetido no fim das páginas de conteúdo. @param {string} title */
function ctaBand(title = 'Conte o que aconteceu') {
  return `<section class="section cta-band" aria-labelledby="cta-title">
  <div class="container cta-inner">
    <div>
      <h2 id="cta-title">${esc(title)}</h2>
      <p class="lead">O formulário leva cerca de 2 minutos. Retornamos pelo canal que você escolher.</p>
    </div>
    <a class="btn btn-primary" href="/contato">Solicitar atendimento ${icon.arrow}</a>
  </div>
</section>`;
}

const steps = `<ol class="steps">
  <li class="step"><span class="step-num" aria-hidden="true">1</span><div><h3>Você envia sua mensagem</h3><p>Conte o essencial pelo formulário. Leva cerca de 2 minutos.</p></div></li>
  <li class="step"><span class="step-num" aria-hidden="true">2</span><div><h3>Retornamos pelo canal escolhido</h3><p>Por e-mail ou telefone, para entender melhor o caso e marcar uma conversa.</p></div></li>
  <li class="step"><span class="step-num" aria-hidden="true">3</span><div><h3>Você decide com clareza</h3><p>Explicamos caminhos, riscos e prazos. Honorários são apresentados por escrito antes de qualquer contratação.</p></div></li>
</ol>`;

/**
 * @param {SiteConfig} site
 * @param {Record<string, string>} assets mapa nome lógico -> URL com hash (fotos)
 */
export function pages(site, assets) {
  const HEAD_SIZES = '(min-width: 960px) 420px, calc(100vw - 40px)';
  const CARD_SIZES = '(min-width: 1200px) 560px, (min-width: 768px) 46vw, calc(100vw - 40px)';
  const allFaqs = faqList(site);
  const byGroup = (/** @type {string} */ g) => allFaqs.filter((f) => f.grupo === g);

  const home = {
    path: '/',
    file: 'index.html',
    title: 'Início',
    description:
      'WZY Advogados: orientação e representação em Direito do Trabalho e Direito Civil. Explicamos seus direitos com clareza. Solicite atendimento pelo site.',
    body: `<section class="hero">
  <div class="container hero-inner">
    <div class="hero-text">
    <h1>Direito do Trabalho e Direito Civil, explicados com clareza e conduzidos com rigor.</h1>
    <p class="lead">O ${esc(site.name)} orienta e representa pessoas e empresas em questões trabalhistas e cíveis. Conte o que aconteceu e retornamos pelo canal que você preferir.</p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="/contato">Solicitar atendimento ${icon.arrow}</a>
      <a class="link-quiet" href="/perguntas-frequentes">Ver perguntas frequentes</a>
    </div>
    </div>
    ${foto('biblioteca', assets, { sizes: HEAD_SIZES, eager: true, className: 'hero-photo' })}
  </div>
</section>

<section class="section" aria-labelledby="areas-title">
  <div class="container">
    <h2 id="areas-title">Áreas de atuação</h2>
    <div class="grid-2">
      <article class="card card-media">
        ${foto('trabalho', assets, { sizes: CARD_SIZES, className: 'card-photo' })}
        <h3>Direito do Trabalho</h3>
        <ul class="list">
          <li>Verbas rescisórias e FGTS</li>
          <li>Horas extras e jornada</li>
          <li>Vínculo de emprego sem registro</li>
          <li>Assédio moral e acidentes de trabalho</li>
          <li>Orientação a empregadores</li>
        </ul>
        <a class="link-arrow" href="/direito-trabalhista">Saiba mais sobre Direito do Trabalho ${icon.arrow}</a>
      </article>
      <article class="card card-media">
        ${foto('contrato', assets, { sizes: CARD_SIZES, className: 'card-photo' })}
        <h3>Direito Civil</h3>
        <ul class="list">
          <li>Contratos: elaboração, revisão e rescisão</li>
          <li>Cobranças e dívidas</li>
          <li>Indenização por danos materiais e morais</li>
          <li>Direito do consumidor</li>
          <li>Responsabilidade civil</li>
        </ul>
        <a class="link-arrow" href="/direito-civil">Saiba mais sobre Direito Civil ${icon.arrow}</a>
      </article>
    </div>
  </div>
</section>

<section class="section section-alt" aria-labelledby="como-title">
  <div class="container">
    <h2 id="como-title">Como funciona o atendimento</h2>
    ${steps}
  </div>
</section>

<section class="section" aria-labelledby="faq-title">
  <div class="container narrow">
    <h2 id="faq-title">Perguntas comuns</h2>
    ${faqDetails(allFaqs.filter((f) => ['primeiro-atendimento', 'honorarios', 'prazo-trabalhista', 'prazo-indenizacao'].includes(f.id)))}
    <p><a class="link-arrow" href="/perguntas-frequentes">Ver todas as perguntas ${icon.arrow}</a></p>
  </div>
</section>
${ctaBand()}`,
  };

  const team = equipe.length
    ? `<section class="section" aria-labelledby="equipe-title">
  <div class="container">
    <h2 id="equipe-title">Equipe</h2>
    <div class="grid-3">${equipe
      .map(
        (p) =>
          `<article class="card"><h3>${esc(p.nome)}</h3><p class="muted">${esc(p.funcao)} · ${esc(p.oab)}</p><p>${esc(p.resumo)}</p></article>`,
      )
      .join('')}</div>
  </div>
</section>`
    : '';

  const officeData = [
    site.legalName && `<div><dt>Razão social</dt><dd>${esc(site.legalName)}</dd></div>`,
    site.oab && `<div><dt>Registro na OAB</dt><dd>${esc(site.oab)}</dd></div>`,
    site.cnpj && `<div><dt>CNPJ</dt><dd>${esc(site.cnpj)}</dd></div>`,
    site.address && `<div><dt>Endereço</dt><dd>${esc(site.address)}</dd></div>`,
    site.hours && `<div><dt>Horário de atendimento</dt><dd>${esc(site.hours)}</dd></div>`,
  ]
    .filter(Boolean)
    .join('');

  const quemSomos = {
    path: '/quem-somos',
    file: 'quem-somos.html',
    nav: '/quem-somos',
    title: 'Quem somos',
    description:
      'Conheça o WZY Advogados: escritório dedicado ao Direito do Trabalho e ao Direito Civil, com atendimento direto, linguagem clara e sigilo profissional.',
    body: `<section class="page-head page-head-media">
  <div class="container page-head-inner">
    <div>
    <h1>Quem somos</h1>
    <p class="lead">O ${esc(site.name)} é um escritório de advocacia dedicado ao Direito do Trabalho e ao Direito Civil. Atendemos pessoas e empresas que precisam entender seus direitos e tomar decisões com segurança.</p>
    </div>
    ${foto('reuniao', assets, { sizes: HEAD_SIZES, eager: true, className: 'head-photo' })}
  </div>
</section>

<section class="section" aria-labelledby="principios-title">
  <div class="container">
    <h2 id="principios-title">Como trabalhamos</h2>
    <div class="grid-3">
      <article class="card">
        <h3>Linguagem clara</h3>
        <p>Explicamos o caso sem juridiquês: o que está em jogo, quais são os caminhos e o que cada um pode custar.</p>
      </article>
      <article class="card">
        <h3>Honestidade sobre riscos</h3>
        <p>Não prometemos resultado. Avaliamos chances e riscos com franqueza, inclusive quando a melhor opção é não entrar com uma ação.</p>
      </article>
      <article class="card">
        <h3>Sigilo profissional</h3>
        <p>Tudo o que você nos conta é protegido pelo sigilo previsto no Estatuto da Advocacia e no Código de Ética da OAB.</p>
      </article>
    </div>
  </div>
</section>
${team}
${
  officeData
    ? `<section class="section section-alt" aria-labelledby="dados-title"><div class="container narrow"><h2 id="dados-title">Dados do escritório</h2><dl class="data-list">${officeData}</dl></div></section>`
    : ''
}
${ctaBand('Fale com o escritório')}`,
  };

  /**
   * @param {{path: string, file: string, title: string, h1: string, description: string, lead: string, cobre: string[], docs: string[], prazos: string, grupo: string, ctaTitle: string, foto: import('./foto.js').NomeFoto}} a
   */
  const areaPage = (a) => ({
    path: a.path,
    file: a.file,
    nav: a.path,
    title: a.title,
    description: a.description,
    body: `<section class="page-head page-head-media">
  <div class="container page-head-inner">
    <div>
    <h1>${esc(a.h1)}</h1>
    <p class="lead">${esc(a.lead)}</p>
    <a class="btn btn-primary" href="/contato">Solicitar atendimento ${icon.arrow}</a>
    </div>
    ${foto(a.foto, assets, { sizes: HEAD_SIZES, eager: true, className: 'head-photo' })}
  </div>
</section>
<section class="section" aria-labelledby="cobre-title">
  <div class="container grid-2">
    <div>
      <h2 id="cobre-title">Em que podemos ajudar</h2>
      <ul class="list">${a.cobre.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
    </div>
    <div class="card">
      <h2 class="h3">Documentos que ajudam na primeira conversa</h2>
      <ul class="list">${a.docs.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
      <p class="muted">Não tem todos? Tudo bem. Comece pelo que tiver.</p>
    </div>
  </div>
</section>
<section class="section section-alt" aria-labelledby="prazo-title">
  <div class="container narrow">
    <h2 id="prazo-title">Atenção aos prazos</h2>
    <p>${esc(a.prazos)}</p>
  </div>
</section>
<section class="section" aria-labelledby="duvidas-title">
  <div class="container narrow">
    <h2 id="duvidas-title">Dúvidas comuns sobre ${esc(a.title)}</h2>
    ${faqDetails(byGroup(a.grupo))}
  </div>
</section>
${ctaBand(a.ctaTitle)}`,
  });

  const trabalhista = areaPage({
    path: '/direito-trabalhista',
    file: 'direito-trabalhista.html',
    title: 'Direito Trabalhista',
    h1: 'Direito do Trabalho',
    description:
      'Advocacia trabalhista: verbas rescisórias, horas extras, vínculo sem registro, assédio e acidentes de trabalho. Veja prazos e documentos e solicite atendimento.',
    lead: 'Orientamos trabalhadores e empregadores em toda a relação de trabalho, da contratação ao encerramento do contrato, na negociação e na Justiça do Trabalho.',
    cobre: [
      'Cálculo e cobrança de verbas rescisórias e FGTS',
      'Horas extras, intervalos e adicional noturno',
      'Reconhecimento de vínculo de emprego sem carteira assinada',
      'Assédio moral e sexual no trabalho',
      'Acidentes e doenças relacionados ao trabalho',
      'Rescisão indireta por falta grave do empregador',
      'Orientação preventiva e defesa de empregadores',
    ],
    docs: [
      'Carteira de trabalho (física ou digital)',
      'Contracheques e termo de rescisão (TRCT)',
      'Extrato do FGTS',
      'Registros ou anotações de horário',
      'Mensagens e e-mails sobre o trabalho',
    ],
    prazos:
      'A ação trabalhista deve ser proposta em até 2 anos após o fim do contrato, e alcança direitos dos últimos 5 anos (Constituição Federal, art. 7º, XXIX). Depois disso, os direitos podem se perder. Se o contrato terminou há algum tempo, procure orientação o quanto antes.',
    grupo: 'trabalhista',
    foto: 'trabalho',
    ctaTitle: 'Tem uma questão trabalhista?',
  });

  const civil = areaPage({
    path: '/direito-civil',
    file: 'direito-civil.html',
    title: 'Direito Civil',
    h1: 'Direito Civil',
    description:
      'Advocacia cível: contratos, cobranças, indenizações por danos materiais e morais e direito do consumidor. Veja prazos e documentos e solicite atendimento.',
    lead: 'Atuamos em conflitos e negócios do dia a dia: contratos, dívidas, indenizações e relações de consumo, buscando acordo quando possível e ação judicial quando necessário.',
    cobre: [
      'Elaboração, revisão e rescisão de contratos',
      'Cobrança de valores e defesa em cobranças',
      'Indenização por danos materiais e morais',
      'Problemas com produtos, serviços e bancos (direito do consumidor)',
      'Responsabilidade civil por acidentes e prejuízos',
      'Notificações extrajudiciais e acordos',
    ],
    docs: [
      'Contratos, recibos e notas fiscais',
      'Comprovantes de pagamento',
      'Protocolos de atendimento e conversas',
      'Fotos, laudos ou orçamentos do prejuízo',
      'Dados da outra parte, se tiver',
    ],
    prazos:
      'Os prazos variam: a reparação civil prescreve em 3 anos (Código Civil, art. 206, § 3º, V), dívidas em documento em 5 anos (art. 206, § 5º, I) e reclamações por defeito aparente de produto em 30 ou 90 dias (Código de Defesa do Consumidor, art. 26). Reúna os documentos e busque orientação logo.',
    grupo: 'civil',
    foto: 'contrato',
    ctaTitle: 'Tem uma questão cível?',
  });

  const groupOrder = /** @type {Array<keyof typeof GRUPOS>} */ (Object.keys(GRUPOS));
  const faqPage = {
    path: '/perguntas-frequentes',
    file: 'perguntas-frequentes.html',
    nav: '/perguntas-frequentes',
    title: 'Perguntas frequentes',
    description:
      'Respostas diretas sobre atendimento, honorários, prazos trabalhistas e cíveis, direitos na demissão, consumidor e sigilo. Com a base legal de cada resposta.',
    body: `<section class="page-head">
  <div class="container narrow">
    <h1>Perguntas frequentes</h1>
    <p class="lead">Respostas gerais, com a base legal. Cada caso tem particularidades: para uma análise do seu, fale com o escritório.</p>
  </div>
</section>
<section class="section">
  <div class="container narrow">
    <nav class="toc" aria-label="Temas desta página">
      <ul>${groupOrder.map((g) => `<li><a href="#tema-${g}">${esc(GRUPOS[g])}</a></li>`).join('')}</ul>
    </nav>
    ${groupOrder
      .map(
        (g) =>
          `<section class="faq-group" aria-labelledby="tema-${g}"><h2 id="tema-${g}" tabindex="-1">${esc(GRUPOS[g])}</h2>${faqDetails(byGroup(g))}</section>`,
      )
      .join('')}
  </div>
</section>
${ctaBand('Não encontrou sua dúvida?')}`,
  };

  const directChannels = [
    site.whatsapp &&
      `<li><a class="channel" href="https://wa.me/55${esc(site.whatsapp)}" rel="noopener" target="_blank">WhatsApp<span class="visually-hidden"> (abre em nova aba)</span></a></li>`,
    site.phone && `<li><a class="channel" href="tel:+55${esc(site.phone.replace(/\D/g, ''))}">Telefone: ${esc(site.phone)}</a></li>`,
    site.email && `<li><a class="channel" href="mailto:${esc(site.email)}">E-mail: ${esc(site.email)}</a></li>`,
  ]
    .filter(Boolean)
    .join('');

  const areaOptions = Object.entries(AREAS)
    .map(([value, label]) => `<option value="${esc(value)}">${esc(label)}</option>`)
    .join('');

  const contato = {
    path: '/contato',
    file: 'contato.html',
    nav: '/contato',
    title: 'Contato',
    description:
      'Solicite atendimento ao WZY Advogados em Direito do Trabalho ou Direito Civil. Formulário rápido, retorno pelo canal que você preferir.',
    body: `<section class="page-head">
  <div class="container narrow">
    <h1>Solicitar atendimento</h1>
    <p class="lead">Conte o essencial do seu caso. Leva cerca de 2 minutos e retornamos pelo canal que você indicar.</p>
  </div>
</section>
<section class="section section-tight">
  <div class="container contact-grid">
    <div class="form-wrap" data-contact>
      <form class="form card" method="post" action="/api/contato" novalidate data-contact-form>
        <p class="form-progress" data-form-progress>Preencha os campos abaixo.</p>
        <p class="form-alert" role="alert" data-form-alert hidden></p>

        <div class="field">
          <label for="f-name">Nome</label>
          <input id="f-name" name="name" type="text" autocomplete="name" maxlength="120" required aria-describedby="f-name-error">
          <p class="field-error" id="f-name-error" data-error-for="name"></p>
        </div>

        <fieldset class="fieldset">
          <legend>Como prefere ser contatado? <span class="hint">Informe ao menos um.</span></legend>
          <div class="field">
            <label for="f-email">E-mail</label>
            <input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" maxlength="254" aria-describedby="f-email-error">
            <p class="field-error" id="f-email-error" data-error-for="email"></p>
          </div>
          <div class="field">
            <label for="f-phone">Telefone ou WhatsApp <span class="hint">com DDD</span></label>
            <input id="f-phone" name="phone" type="tel" autocomplete="tel-national" inputmode="tel" maxlength="20" placeholder="(11) 91234-5678" aria-describedby="f-phone-error">
            <p class="field-error" id="f-phone-error" data-error-for="phone"></p>
          </div>
        </fieldset>

        <div class="field">
          <label for="f-area">Assunto</label>
          <select id="f-area" name="area" required aria-describedby="f-area-error">
            <option value="">Escolha uma opção</option>
            ${areaOptions}
          </select>
          <p class="field-error" id="f-area-error" data-error-for="area"></p>
        </div>

        <div class="field">
          <label for="f-message">O que aconteceu?</label>
          <textarea id="f-message" name="message" rows="6" maxlength="2000" required aria-describedby="f-message-help f-message-count f-message-error"></textarea>
          <p class="hint" id="f-message-help">Resuma os fatos e datas importantes. Não inclua documentos, dados de saúde ou números como CPF: pediremos o que for necessário depois.</p>
          <p class="hint counter" id="f-message-count" data-counter aria-live="off">0 de 2.000 caracteres</p>
          <p class="field-error" id="f-message-error" data-error-for="message"></p>
        </div>

        <div class="hp-field" aria-hidden="true">
          <label for="f-website">Não preencha este campo</label>
          <input id="f-website" name="website" type="text" tabindex="-1" autocomplete="off">
        </div>

        <div class="field field-check">
          <input id="f-privacy" name="privacyAck" type="checkbox" required aria-describedby="f-privacy-error">
          <label for="f-privacy">Li a <a href="/politica-de-privacidade" target="_blank" rel="noopener">Política de Privacidade<span class="visually-hidden"> (abre em nova aba)</span></a> e declaro ter 18 anos ou mais (ou ser responsável legal pela pessoa envolvida).</label>
          <p class="field-error" id="f-privacy-error" data-error-for="privacyAck"></p>
        </div>

        <button class="btn btn-primary btn-block" type="submit" data-submit>Enviar mensagem</button>
        <p class="hint">Seus dados são usados apenas para responder a este pedido e são excluídos após ${site.retentionDays} dias se não houver contratação.</p>
      </form>

      <div class="card success" data-contact-success tabindex="-1" hidden>
        <h2>Mensagem recebida</h2>
        <p class="lead">Obrigado por confiar no ${esc(site.name)}. Vamos ler com atenção e retornar pelo contato que você informou.</p>
        <p>Enquanto isso, separe os documentos que tiver sobre o caso. Eles ajudam muito na primeira conversa.</p>
        <p><a class="link-arrow" href="/perguntas-frequentes">Ver perguntas frequentes ${icon.arrow}</a></p>
      </div>
    </div>

    <aside class="contact-aside" aria-labelledby="depois-title">
      <h2 id="depois-title" class="h3">O que acontece depois</h2>
      ${steps}
      ${directChannels ? `<h2 class="h3">Prefere falar direto?</h2><ul class="channels">${directChannels}</ul>` : ''}
    </aside>
  </div>
</section>`,
  };

  const notFound = {
    path: '/404',
    file: '404.html',
    title: 'Página não encontrada',
    description: 'A página procurada não existe ou mudou de endereço.',
    noindex: true,
    body: `<section class="page-head">
  <div class="container narrow">
    <h1>Página não encontrada</h1>
    <p class="lead">O endereço pode ter mudado ou estar digitado de outra forma. Veja onde encontrar o que você procura:</p>
    <ul class="list">
      <li><a href="/">Página inicial</a></li>
      <li><a href="/direito-trabalhista">Direito do Trabalho</a></li>
      <li><a href="/direito-civil">Direito Civil</a></li>
      <li><a href="/perguntas-frequentes">Perguntas frequentes</a></li>
    </ul>
    <a class="btn btn-primary" href="/contato">Solicitar atendimento ${icon.arrow}</a>
  </div>
</section>`,
  };

  return { home, quemSomos, trabalhista, civil, faqPage, contato, notFound };
}
