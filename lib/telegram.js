import crypto from 'node:crypto';

export const TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';

export function webhookSecret() {
  return crypto.createHash('sha256').update(`bebia:${TOKEN}`).digest('hex').slice(0, 48);
}

// TELEGRAM_ALLOWED="123456:Павел,789012:Светлана"
export function allowedUsers() {
  const map = new Map();
  for (const part of String(process.env.TELEGRAM_ALLOWED || '').split(',')) {
    const [id, ...name] = part.trim().split(':');
    if (/^\d+$/.test(id)) map.set(id, name.join(':').trim() || id);
  }
  return map;
}

export async function tg(method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new Error(`telegram ${method}: ${data.description || res.status}`);
  return data.result;
}

export function reply(chatId, text) {
  return tg('sendMessage', { chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true });
}

export function esc(s) {
  return String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}
