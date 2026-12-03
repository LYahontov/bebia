import { verifySignature } from '../lib/flitt.js';
import { get, set, incrby, lpush } from '../lib/store.js';
import { json, bodyOf } from '../lib/http.js';
import { FLITT } from '../lib/config.js';

// Flitt присылает сюда результат каждого платежа (POST, JSON).
// Засчитываем только одобренные платежи с верной подписью и только один раз.
export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'method' });
  const p = bodyOf(req);
  const data = p.response && typeof p.response === 'object' ? p.response : p;

  if (!verifySignature(data)) {
    console.warn('callback: bad signature', data.order_id);
    return json(res, 400, { error: 'signature' });
  }
  if (String(data.merchant_id) !== String(FLITT.merchantId)) return json(res, 400, { error: 'merchant' });

  const orderId = String(data.order_id || '');
  if (!orderId.startsWith('bebia_')) return json(res, 200, { ok: true, ignored: true });

  const raw = await get(`order:${orderId}`);
  const order = raw ? JSON.parse(raw) : {};
  order.status = data.order_status;
  order.amount = Math.round((Number(data.amount) || 0) / 100) || order.amount;
  await set(`order:${orderId}`, JSON.stringify(order), { ex: 60 * 60 * 24 * 30 });

  if (data.order_status === 'approved' && data.currency === 'GEL') {
    const first = await set(`paid:${orderId}`, '1', { nx: true });
    if (first === 'OK') {
      const tetri = Number(data.amount) || 0;
      await incrby('total_tetri', tetri);
      await incrby('donors_count', 1);
      let md = {};
      try { md = JSON.parse(data.merchant_data || '{}'); } catch {}
      await lpush('donors', JSON.stringify({ name: md.name || '', emoji: md.emoji || '', amount: Math.round(tetri / 100), ts: Date.now() }));
    }
  }
  return json(res, 200, { ok: true });
}
