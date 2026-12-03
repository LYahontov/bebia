import crypto from 'node:crypto';
import { createCheckout } from '../lib/flitt.js';
import { set } from '../lib/store.js';
import { json, bodyOf } from '../lib/http.js';
import { EMOJIS, MIN_GEL, MAX_GEL, siteUrl } from '../lib/config.js';

// POST /api/donate  { amount, name?, emoji?, lang? }  →  { checkoutUrl, orderId }
export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'method' });
  const b = bodyOf(req);

  const amount = Math.floor(Number(String(b.amount || '').replace(/[^0-9]/g, '')));
  if (!amount || amount < MIN_GEL || amount > MAX_GEL) return json(res, 400, { error: 'amount' });

  const name = String(b.name || '').replace(/[<>\n\r\t]/g, '').trim().slice(0, 30);
  const emoji = EMOJIS.includes(b.emoji) ? b.emoji : '';
  const lang = b.lang === 'ka' ? 'ka' : 'ru';

  const orderId = `bebia_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const base = siteUrl(req);

  await set(`order:${orderId}`, JSON.stringify({ amount, name, emoji, lang, status: 'created', ts: Date.now() }), { ex: 60 * 60 * 24 * 30 });

  try {
    const checkoutUrl = await createCheckout({
      orderId,
      amountTetri: amount * 100,
      desc: lang === 'ka' ? 'Bebia — საჩუქარი ბებიებისთვის' : 'Bebia — подарок бабушкам',
      responseUrl: `${base}/api/return`,
      callbackUrl: `${base}/api/flitt-callback`,
      merchantData: JSON.stringify({ name, emoji, lang }),
      lang,
    });
    return json(res, 200, { checkoutUrl, orderId });
  } catch (e) {
    console.error('donate: checkout error', e.message, e.details);
    return json(res, 502, { error: 'checkout' });
  }
}
