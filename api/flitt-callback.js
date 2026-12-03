import { json, bodyOf } from '../lib/http.js';
import { processResult, unwrap } from '../lib/payment.js';
import { log } from '../lib/log.js';

// Flitt server-to-server notification about each payment.
export default async function handler(req, res) {
  log('callback.received', { method: req.method, contentType: req.headers['content-type'] || '' });
  if (req.method !== 'POST') return json(res, 405, { error: 'method' });
  try {
    const r = await processResult(unwrap(bodyOf(req)), 'callback');
    // 400 only for a forged request; otherwise 200 so Flitt stops retrying.
    return json(res, r.reason === 'signature' ? 400 : 200, { ok: r.ok });
  } catch (e) {
    log('callback.error', { message: e.message });
    return json(res, 500, { error: 'internal' });
  }
}
