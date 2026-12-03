// Настройки сбора. Секреты берутся только из переменных окружения Vercel.

export const GOAL_GEL = Number(process.env.GOAL_GEL || 5000);
export const PACK_PRICE_GEL = Number(process.env.PACK_PRICE_GEL || 100);
export const PACKS_GOAL = Number(process.env.PACKS_GOAL || 50);

// Flitt. Без своих реквизитов работает публичный тестовый мерчант Flitt
// (из документации docs.flitt.com): реальные деньги не списываются.
export const FLITT = {
  merchantId: process.env.FLITT_MERCHANT_ID || '1549901',
  secretKey: process.env.FLITT_SECRET_KEY || 'test',
  apiUrl: process.env.FLITT_API_URL || 'https://pay.flitt.com/api/checkout/url',
  isTest: !process.env.FLITT_MERCHANT_ID,
};

export const MIN_GEL = 1;
export const MAX_GEL = 10000;

export const EMOJIS = ['🌸', '☕', '💛', '🤍', '🍯', '🧣', '🎄', '🌿', '🍊', '✨'];

export function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  return `${proto}://${host}`;
}
