/**
 * Chat de perguntas comuns. Não usa IA: respostas pré-definidas, busca local no navegador.
 * Nada do que a pessoa digita sai do navegador. Todo texto é inserido com textContent (SEG-11).
 */
const FAQ_URL = '__FAQ_JSON__';
const SUGGESTED = ['areas', 'primeiro-atendimento', 'prazo-trabalhista', 'verbas-sem-justa-causa', 'prazo-indenizacao'];
const MAX_OPTIONS = 5;

/** @typedef {{ id: string, grupo: string, pergunta: string, resposta: string }} Faq */

/** @type {HTMLDialogElement | null} */
let dialog = null;
/** @type {Promise<Faq[]> | null} */
let faqPromise = null;

const norm = (/** @type {string} */ s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** @template {keyof HTMLElementTagNameMap} K @param {K} tag @param {string} [cls] @param {string} [text] */
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function loadFaqs() {
  if (!faqPromise) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    faqPromise = fetch(FAQ_URL, { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .finally(() => clearTimeout(timer))
      .catch((err) => {
        faqPromise = null; // permite tentar de novo
        throw err;
      });
  }
  return faqPromise;
}

function build() {
  const d = /** @type {HTMLDialogElement} */ (el('dialog', 'chat'));
  d.setAttribute('aria-labelledby', 'chat-title');
  d.innerHTML = `
    <div class="chat-head">
      <h2 id="chat-title">Perguntas frequentes</h2>
      <button class="chat-close" type="button" aria-label="Fechar perguntas frequentes">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </div>
    <div class="chat-body" role="log" aria-live="polite" aria-relevant="additions"></div>
    <div class="chat-foot">
      <div class="field">
        <label class="visually-hidden" for="chat-search">Buscar pergunta</label>
        <input id="chat-search" type="search" autocomplete="off" placeholder="Buscar: demissão, prazo, honorários…" maxlength="80">
      </div>
      <ul class="chat-options" aria-label="Perguntas sugeridas"></ul>
      <div class="chat-actions">
        <a class="btn btn-secondary btn-small" href="/perguntas-frequentes">Ver todas</a>
        <a class="btn btn-primary btn-small" href="/contato">Falar com o escritório</a>
      </div>
    </div>`;
  document.body.append(d);

  const body = /** @type {HTMLElement} */ (d.querySelector('.chat-body'));
  const options = /** @type {HTMLElement} */ (d.querySelector('.chat-options'));
  const search = /** @type {HTMLInputElement} */ (d.querySelector('#chat-search'));

  body.append(
    el('p', 'chat-msg chat-msg-bot', 'Olá. Escolha uma pergunta abaixo ou busque por um tema.'),
    el('p', 'chat-note', 'Respostas gerais, que não substituem a análise do seu caso.'),
  );

  /** @param {Faq[]} all @param {string} query */
  const renderOptions = (all, query) => {
    options.replaceChildren();
    const q = norm(query.trim());
    const list = q
      ? all.filter((f) => norm(`${f.pergunta} ${f.resposta}`).includes(q)).slice(0, MAX_OPTIONS)
      : SUGGESTED.map((id) => all.find((f) => f.id === id)).filter((f) => f !== undefined);
    if (list.length === 0) {
      const li = el('li', 'chat-note', `Nenhuma pergunta encontrada para “${query.trim()}”. Envie sua dúvida pelo contato.`);
      options.append(li);
      return;
    }
    for (const f of list) {
      const li = el('li');
      const btn = el('button', 'chat-option', f.pergunta);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        body.append(el('p', 'chat-msg chat-msg-user', f.pergunta), el('p', 'chat-msg chat-msg-bot', f.resposta));
        body.scrollTop = body.scrollHeight;
      });
      li.append(btn);
      options.append(li);
    }
  };

  const showLoading = () => {
    options.replaceChildren();
    for (let i = 0; i < 3; i++) {
      const li = el('li', 'skeleton');
      li.setAttribute('aria-hidden', 'true');
      options.append(li);
    }
    options.setAttribute('aria-busy', 'true');
  };

  const showError = () => {
    options.removeAttribute('aria-busy');
    options.replaceChildren();
    const li = el('li', 'chat-note', 'Não foi possível carregar as perguntas agora. ');
    const retry = el('button', 'chat-option', 'Tentar de novo');
    retry.type = 'button';
    retry.addEventListener('click', start);
    const wrap = el('li');
    wrap.append(retry);
    options.append(li, wrap);
  };

  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let debounce;
  function start() {
    showLoading();
    loadFaqs().then(
      (all) => {
        options.removeAttribute('aria-busy');
        renderOptions(all, search.value);
        search.oninput = () => {
          clearTimeout(debounce);
          debounce = setTimeout(() => renderOptions(all, search.value), 300); // PERF-03
        };
      },
      showError,
    );
  }
  start();

  /** @type {HTMLElement} */ (d.querySelector('.chat-close')).addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => {
    if (e.target === d) d.close(); // clique fora do painel
  });
  return d;
}

/** @param {HTMLElement} opener */
export function openChat(opener) {
  if (!dialog) dialog = build();
  dialog.addEventListener('close', () => opener.focus(), { once: true });
  dialog.showModal();
}
