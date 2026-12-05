/**
 * Dados públicos do escritório, lidos do ambiente no momento do build.
 * Campo vazio = o item correspondente não aparece no site (nenhum link quebrado ou dado inventado).
 */
const v = (/** @type {string} */ key) => (process.env[key] ?? '').trim();

export function siteConfig() {
  const days = Number(v('LEAD_RETENTION_DAYS') || 180);
  return {
    url: (v('SITE_URL') || (v('VERCEL_PROJECT_PRODUCTION_URL') ? `https://${v('VERCEL_PROJECT_PRODUCTION_URL')}` : 'http://localhost:3000')).replace(/\/+$/, ''),
    env: v('NODE_ENV') || 'development',
    // No Vercel, só o deploy de produção é indexado; prévias (preview) ficam fora do Google.
    indexable: v('VERCEL') ? v('VERCEL_ENV') === 'production' : v('NODE_ENV') === 'production',
    name: v('FIRM_NAME') || 'WZY Advogados',
    legalName: v('FIRM_LEGAL_NAME'),
    cnpj: v('FIRM_CNPJ'),
    oab: v('FIRM_OAB_REGISTRATION'),
    address: v('FIRM_ADDRESS'),
    phone: v('FIRM_PHONE'),
    whatsapp: v('FIRM_WHATSAPP').replace(/\D/g, ''),
    email: v('FIRM_EMAIL'),
    hours: v('FIRM_HOURS'),
    dpoName: v('DPO_NAME'),
    privacyEmail: v('PRIVACY_EMAIL'),
    retentionDays: Number.isFinite(days) && days > 0 ? days : 180,
  };
}

/** @typedef {ReturnType<typeof siteConfig>} SiteConfig */
