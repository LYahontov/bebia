import { get } from '../lib/store.js';
import { json } from '../lib/http.js';
import { log } from '../lib/log.js';

// GET /api/order?id=…  →  { status, amount }
export default async function handler(req, res) {
  const id = String((req.query || {}).id || '').replace(/[^a-zA-Z0-9_]/g, '');
  if (!id) return json(res, 400, { error: 'id' });
  const raw = await get(`order:${id}`);
  if (!raw) { log('order.not_found', { orderId: id }); return json(res, 404, { status: 'unknown' }); }
  const o = JSON.parse(raw);
  return json(res, 200, { status: o.status, amount: o.amount });
}
