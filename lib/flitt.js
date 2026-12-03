import crypto from 'node:crypto';
import { FLITT } from './config.js';

// Подпись Flitt: SHA-1 от "ключ|значения непустых параметров, отсортированных по имени".
// Параметры signature и response_signature_string в подпись не входят.
export function buildSignature(params, secretKey = FLITT.secretKey) {
  const values = Object.keys(params)
    .filter((k) => k !== 'signature' && k !== 'response_signature_string')
    .sort()
    .map((k) => params[k])
    .filter((v) => v !== undefined && v !== null && String(v) !== '')
    .map(String);
  return crypto.createHash('sha1').update([secretKey, ...values].join('|'), 'utf8').digest('hex');
}

export function verifySignature(params, secretKey = FLITT.secretKey) {
  if (!params || !params.signature) return false;
  const expected = buildSignature(params, secretKey);
  const a = Buffer.from(expected);
  const b = Buffer.from(String(params.signature).toLowerCase());
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function createCheckout({ orderId, amountTetri, desc, responseUrl, callbackUrl, merchantData, lang }) {
  const request = {
    order_id: orderId,
    merchant_id: FLITT.merchantId,
    order_desc: desc,
    amount: amountTetri,
    currency: 'GEL',
    response_url: responseUrl,
    server_callback_url: callbackUrl,
    merchant_data: merchantData,
    lang: lang === 'ka' ? 'ka' : 'ru',
  };
  request.signature = buildSignature(request);

  const res = await fetch(FLITT.apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ request }),
  });
  const data = await res.json().catch(() => ({}));
  const r = data.response || {};
  if (r.response_status !== 'success' || !r.checkout_url) {
    const err = new Error(r.error_message || 'Flitt checkout failed');
    err.details = r;
    throw err;
  }
  return r.checkout_url;
}
