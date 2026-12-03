import { listExpenses } from '../lib/expenses.js';
import { TOKEN, tg } from '../lib/telegram.js';
import { log } from '../lib/log.js';

// GET /api/receipt?id=exp_… — receipt photo from Telegram, without exposing the bot token.
export default async function handler(req, res) {
  const id = String((req.query || {}).id || '').replace(/[^a-zA-Z0-9_]/g, '');
  const e = (await listExpenses()).find((x) => x.id === id);
  if (!e || !e.photo || !TOKEN) { res.statusCode = 404; return res.end('not found'); }
  try {
    const f = await tg('getFile', { file_id: e.photo });
    const img = await fetch(`https://api.telegram.org/file/bot${TOKEN}/${f.file_path}`);
    res.statusCode = 200;
    res.setHeader('Content-Type', img.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.end(Buffer.from(await img.arrayBuffer()));
  } catch (err) {
    log('receipt.error', { id, message: err.message });
    res.statusCode = 502; res.end('error');
  }
}
