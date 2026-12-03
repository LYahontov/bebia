import { bodyOf } from '../lib/http.js';
import { processResult, unwrap } from '../lib/payment.js';
import { log } from '../lib/log.js';

// The donor comes back here from Flitt (POST with the signed result, or GET).
// The result is processed here too, in case the server callback is late or missing.
export default async function handler(req, res) {
  const data = unwrap(req.method === 'POST' ? bodyOf(req) : req.query || {});
  log('return.received', { method: req.method, contentType: req.headers['content-type'] || '', orderId: data.order_id, status: data.order_status, keys: Object.keys(data) });

  let qs = '';
  const id = String(data.order_id || '').replace(/[^a-zA-Z0-9_]/g, '');
  if (id) {
    qs = `?order=${encodeURIComponent(id)}`;
    if (data.signature) {
      try {
        const r = await processResult(data, 'return');
        if (r.ok && r.status) qs += `&s=${encodeURIComponent(r.status)}&a=${r.amount || ''}`;
      } catch (e) {
        log('return.error', { orderId: id, message: e.message });
      }
    }
  }
  res.statusCode = 303;
  res.setHeader('Location', `/${qs}`);
  res.end();
}
