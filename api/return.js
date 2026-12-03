import { bodyOf } from '../lib/http.js';

// Flitt возвращает донора сюда (POST или GET). Переадресуем на главную с номером заказа.
export default function handler(req, res) {
  const b = req.method === 'POST' ? bodyOf(req) : req.query || {};
  const data = b.response && typeof b.response === 'object' ? b.response : b;
  const id = String(data.order_id || '').replace(/[^a-zA-Z0-9_]/g, '');
  res.statusCode = 303;
  res.setHeader('Location', id ? `/?order=${encodeURIComponent(id)}` : '/');
  res.end();
}
