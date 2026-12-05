/**
 * Formulário de contato: validação em tempo real, rascunho automático, estados de envio.
 * A validação aqui é só conforto: o servidor valida tudo de novo (SEG-10).
 */
const DRAFT_KEY = 'wzy-contact-draft';
const FIELDS = ['name', 'email', 'phone', 'area', 'message'];

/** Mesma regra do servidor (src/server/validation.js). @param {string} input */
export function normalizeBrPhone(input) {
  let d = input.replace(/\D/g, '');
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) d = d.slice(2);
  if ((d.length === 11 || d.length === 12) && d.startsWith('0')) d = d.slice(1);
  if (d.length !== 10 && d.length !== 11) return null;
  if (!/^[1-9][1-9]/.test(d)) return null;
  if (d.length === 11 && d[2] !== '9') return null;
  if (d.length === 10 && !/[2-5]/.test(d[2])) return null;
  return d;
}
/** @param {string} d */
const formatPhone = (d) => `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;

export function initContact() {
  const form = /** @type {HTMLFormElement} */ (document.querySelector('[data-contact-form]'));
  const success = /** @type {HTMLElement} */ (document.querySelector('[data-contact-success]'));
  const alertBox = /** @type {HTMLElement} */ (form.querySelector('[data-form-alert]'));
  const progress = /** @type {HTMLElement} */ (form.querySelector('[data-form-progress]'));
  const counter = /** @type {HTMLElement} */ (form.querySelector('[data-counter]'));
  const submit = /** @type {HTMLButtonElement} */ (form.querySelector('[data-submit]'));
  const f = /** @type {Record<string, HTMLInputElement>} */ (
    Object.fromEntries([...FIELDS, 'privacyAck', 'website'].map((n) => [n, form.elements.namedItem(n)]))
  );
  /** @type {Set<string>} */
  const touched = new Set();

  /** @returns {Record<string, string>} */
  function validate() {
    /** @type {Record<string, string>} */
    const errs = {};
    const name = f.name.value.trim().replace(/\s+/g, ' ');
    if (name.length < 2) errs.name = 'Informe seu nome.';
    else if (!/^[\p{L}\p{M}' .-]+$/u.test(name)) errs.name = 'Use apenas letras, espaços, apóstrofo, ponto ou hífen.';
    const email = f.email.value.trim();
    const phone = f.phone.value.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errs.email = 'Confira o e-mail: falta algo como nome@provedor.com.br.';
    if (phone && !normalizeBrPhone(phone)) errs.phone = 'Confira o telefone: use DDD + número, como (11) 91234-5678.';
    if (!email && !phone) errs.email = 'Informe um e-mail ou um telefone para retornarmos.';
    if (!f.area.value) errs.area = 'Escolha o assunto.';
    const msg = f.message.value.trim();
    if (msg.length < 10) errs.message = 'Conte um pouco mais (mínimo de 10 caracteres).';
    if (!f.privacyAck.checked) errs.privacyAck = 'Marque a ciência da Política de Privacidade para enviar.';
    return errs;
  }

  /** @param {Record<string, string>} errs @param {boolean} [all] */
  function showErrors(errs, all = false) {
    for (const name of [...FIELDS, 'privacyAck']) {
      const out = form.querySelector(`[data-error-for="${name}"]`);
      const show = all || touched.has(name);
      const msg = show ? errs[name] ?? '' : '';
      if (out) out.textContent = msg;
      f[name].setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
  }

  // Quanto falta para enviar (UX-18)
  function updateProgress() {
    const errs = validate();
    const missing = ['name', 'email', 'area', 'message', 'privacyAck'].filter((k) => errs[k]).length;
    progress.textContent =
      missing === 0 ? 'Tudo pronto para enviar.' : missing === 1 ? 'Falta 1 item para enviar.' : `Faltam ${missing} itens para enviar.`;
  }

  function updateCounter() {
    counter.textContent = `${f.message.value.length.toLocaleString('pt-BR')} de 2.000 caracteres`;
  }

  // Rascunho automático na aba (UX-16, UX-17)
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let saveTimer;
  function saveDraft() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify(Object.fromEntries(FIELDS.map((n) => [n, f[n].value]))));
      } catch {
        /* armazenamento indisponível */
      }
    }, 400);
  }
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || 'null');
    if (draft && typeof draft === 'object') {
      for (const n of FIELDS) if (typeof draft[n] === 'string') f[n].value = draft[n].slice(0, 2000);
      if (FIELDS.some((n) => draft[n])) {
        progress.dataset.restored = 'true';
      }
    }
  } catch {
    /* rascunho ilegível: ignora */
  }

  form.addEventListener('input', (e) => {
    const t = /** @type {HTMLInputElement} */ (e.target);
    if (t.name === 'message') updateCounter();
    if (touched.has(t.name)) showErrors(validate());
    updateProgress();
    saveDraft();
  });
  form.addEventListener('change', (e) => {
    const t = /** @type {HTMLInputElement} */ (e.target);
    touched.add(t.name);
    showErrors(validate());
    updateProgress();
  });
  form.addEventListener('focusout', (e) => {
    const t = /** @type {HTMLInputElement} */ (e.target);
    if (!t.name || t.name === 'website') return;
    if (t.name === 'phone') {
      const d = normalizeBrPhone(t.value);
      if (d) t.value = formatPhone(d); // exibe sempre no mesmo padrão (UX-08)
    }
    if (t.name === 'name' || t.name === 'email') t.value = t.value.trim().replace(/\s+/g, ' ');
    if (t.value || t.type === 'checkbox') touched.add(t.name);
    showErrors(validate());
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.hidden = true;
    const errs = validate();
    if (Object.keys(errs).length) {
      showErrors(errs, true);
      focusFirstError(errs);
      return;
    }
    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    submit.textContent = 'Enviando…';
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch('/api/contato', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: f.name.value,
          email: f.email.value,
          phone: f.phone.value,
          area: f.area.value,
          message: f.message.value,
          privacyAck: f.privacyAck.checked,
          website: f.website.value,
        }),
        signal: ctrl.signal,
      });
      if (res.status === 201) {
        try {
          sessionStorage.removeItem(DRAFT_KEY);
        } catch {
          /* ignora */
        }
        form.hidden = true;
        success.hidden = false;
        success.focus();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (res.status === 422 && data.fields) {
        for (const k of Object.keys(data.fields)) touched.add(k);
        showErrors(data.fields, true);
        focusFirstError(data.fields);
        showAlert('Revise os campos destacados.');
      } else if (res.status === 503) {
        showAlert('O formulário está temporariamente indisponível. Tente mais tarde. Seus dados continuam no formulário.');
      } else if (res.status === 429) {
        showAlert('Muitos envios em pouco tempo. Aguarde alguns minutos e tente de novo. Seus dados continuam no formulário.');
      } else {
        showAlert('Não foi possível enviar agora. Tente de novo em instantes. Seus dados continuam no formulário.');
      }
    } catch {
      showAlert('Sem conexão com o servidor. Verifique sua internet e tente de novo. Seus dados continuam no formulário.');
    } finally {
      clearTimeout(timer);
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
      submit.textContent = 'Enviar mensagem';
    }
  });

  /** @param {string} msg */
  function showAlert(msg) {
    alertBox.textContent = msg;
    alertBox.hidden = false;
  }

  /** Foco no primeiro campo com erro, na ordem do formulário (UX-20). @param {Record<string, string>} errs */
  function focusFirstError(errs) {
    const first = [...FIELDS, 'privacyAck'].find((n) => errs[n]);
    if (first) f[first].focus();
  }

  updateCounter();
  if (progress.dataset.restored) {
    progress.textContent = 'Recuperamos o que você já tinha digitado nesta aba.';
  } else {
    updateProgress();
  }
}
