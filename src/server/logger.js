/**
 * Log estruturado em JSON (EXT-08, SEG-23).
 * Regra: nunca registrar nome, e-mail, telefone, mensagem, IP completo, senhas ou tokens.
 * Campos com esses nomes são removidos antes de escrever, como segunda barreira.
 */
const BLOCKED_KEYS = new Set([
  'name', 'email', 'phone', 'message', 'password', 'pass', 'token', 'authorization', 'cookie', 'ip', 'body',
]);

/** @param {Record<string, unknown>} fields */
function redact(fields) {
  /** @type {Record<string, unknown>} */
  const out = {};
  for (const [k, v] of Object.entries(fields)) {
    if (!BLOCKED_KEYS.has(k.toLowerCase())) out[k] = v;
  }
  return out;
}

/** @type {Array<(entry: Record<string, unknown>) => void>} */
const sinks = [];

/**
 * @param {'info' | 'warn' | 'error' | 'security'} level
 * @param {string} event
 * @param {Record<string, unknown>} [fields]
 */
export function log(level, event, fields = {}) {
  const entry = { time: new Date().toISOString(), level, event, ...redact(fields) };
  if (process.env.NODE_ENV !== 'test') {
    const line = JSON.stringify(entry);
    if (level === 'error' || level === 'security') process.stderr.write(line + '\n');
    else process.stdout.write(line + '\n');
  }
  for (const sink of sinks) sink(entry);
}

/** Usado nos testes para inspecionar o que foi registrado. @param {(entry: Record<string, unknown>) => void} fn */
export function addLogSink(fn) {
  sinks.push(fn);
  return () => sinks.splice(sinks.indexOf(fn), 1);
}
