// Optional AI layer, same approach as the Liviy bot: voice → OpenAI transcription,
// free-form phrase → structured expense. Works only when OPENAI_API_KEY is set.
import { TOKEN, tg } from './telegram.js';

const KEY = process.env.OPENAI_API_KEY || '';
const MODEL = process.env.OPENAI_MODEL || 'gpt-5.4-mini';
const TRANSCRIBE_MODEL = process.env.TRANSCRIBE_MODEL || 'gpt-4o-mini-transcribe';

export const aiEnabled = Boolean(KEY);

export async function transcribeVoice(fileId) {
  const f = await tg('getFile', { file_id: fileId });
  const audio = await fetch(`https://api.telegram.org/file/bot${TOKEN}/${f.file_path}`);
  const form = new FormData();
  form.append('file', new Blob([await audio.arrayBuffer()], { type: 'audio/ogg' }), 'voice.ogg');
  form.append('model', TRANSCRIBE_MODEL);
  form.append('language', 'ru');
  form.append('prompt', 'Расходы на подарочные пакеты для бабушек: продукты, гигиена, праздник, плед, лари, штуки.');
  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${KEY}` }, body: form });
  const data = await res.json();
  if (!res.ok) throw new Error(`transcribe: ${data.error?.message || res.status}`);
  return String(data.text || '').trim();
}

const SYSTEM = `Ты разбираешь запись о расходе благотворительного проекта (подарочные пакеты для бабушек Тбилиси).
Верни только JSON: {"category": "food"|"hygiene"|"holiday"|"blanket"|"other"|null, "amount": число в лари или null, "qty": целое число штук или 0, "note": "короткое описание без суммы и категории"}.
food — продукты и еда; hygiene — мыло, шампунь, паста, гигиена; holiday — подарки, сладости, мандарины, открытки; blanket — пледы, одеяла; other — пакеты, упаковка, доставка, такси.
Числа словами переводи в цифры. Если суммы нет — amount null.`;

export async function aiParseExpense(text) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: MODEL, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: text }] }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`parse: ${data.error?.message || res.status}`);
  let p = {};
  try { p = JSON.parse(data.choices?.[0]?.message?.content || '{}'); } catch {}
  const amount = Math.round(Number(p.amount) * 100) / 100;
  if (!amount || amount <= 0 || amount > 100000) return { error: 'amount' };
  if (!['food', 'hygiene', 'holiday', 'blanket', 'other'].includes(p.category)) return { error: 'category' };
  return { amount, qty: Math.max(0, Math.floor(Number(p.qty) || 0)), category: p.category, note: String(p.note || '').slice(0, 120) };
}
