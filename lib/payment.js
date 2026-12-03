import { verifySignature } from './flitt.js';
import { get, set, incrby, lpush, persistent } from './store.js';
import { FLITT } from './config.js';
import { log } from './log.js';

// Flitt sends the payment result twice: to server_callback_url and with the
// donor's return to response_url. Both are handled here; a payment counts once.
export function unwrap(body) {
  if (body && typeof body.response === 'object' && body.response) return body.response;
  return body || {};
}

export async function processResult(data, source) {
  const orderId = String(data.order_id || '');
  const base = { source, orderId, status: data.order_status, amount: data.amount, currency: data.currency, persistent };

  if (!orderId) { log('payment.no_order', { ...base, keys: Object.keys(data) }); return { ok: false, reason: 'no_order' }; }
  if (!verifySignature(data)) { log('payment.bad_signature', { ...base, keys: Object.keys(data) }); return { ok: false, reason: 'signature' }; }
  if (String(data.merchant_id) !== String(FLITT.merchantId)) { log('payment.wrong_merchant', { ...base, merchant: data.merchant_id }); return { ok: false, reason: 'merchant' }; }
  if (!orderId.startsWith('bebia_')) { log('payment.foreign_order', base); return { ok: true, ignored: true }; }

  const amountGel = Math.round((Number(data.amount) || 0) / 100);
  const raw = await get(`order:${orderId}`);
  const order = raw ? JSON.parse(raw) : {};
  order.status = data.order_status;
  order.amount = amountGel || order.amount;
  await set(`order:${orderId}`, JSON.stringify(order), { ex: 60 * 60 * 24 * 30 });

  let counted = false;
  if (data.order_status === 'approved' && data.currency === 'GEL') {
    const first = await set(`paid:${orderId}`, '1', { nx: true });
    if (first === 'OK') {
      const tetri = Number(data.amount) || 0;
      await incrby('total_tetri', tetri);
      await incrby('donors_count', 1);
      let md = {};
      try { md = JSON.parse(data.merchant_data || '{}'); } catch {}
      await lpush('donors', JSON.stringify({ name: md.name || '', emoji: md.emoji || '', amount: Math.round(tetri / 100), ts: Date.now() }));
      counted = true;
    }
  }
  log('payment.processed', { ...base, counted, knownOrder: Boolean(raw) });
  return { ok: true, status: data.order_status, amount: amountGel, counted };
}
