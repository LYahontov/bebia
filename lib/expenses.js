import { get, set, lpush, lrange, lpop } from './store.js';

// Expenses are entered through the Telegram bot and shown on the site.
// One message = one expense: "плед 10 шт 450" or "продукты 1200 гречка, масло".

export const CATEGORIES = [
  { id: 'food', ru: 'Продукты', words: ['продукт', 'еда', 'еду', 'продукты', 'food', 'პროდუქ'] },
  { id: 'hygiene', ru: 'Гигиена', words: ['гигиен', 'мыло', 'шампун', 'паста', 'hygiene', 'ჰიგიენ'] },
  { id: 'holiday', ru: 'Праздник', words: ['праздн', 'подар', 'сладк', 'конфет', 'открытк', 'holiday', 'დღესასწა'] },
  { id: 'blanket', ru: 'Тёплый плед', words: ['плед', 'одеял', 'blanket', 'პლედ'] },
  { id: 'other', ru: 'Прочее', words: ['пакет', 'упаков', 'достав', 'такси', 'прочее', 'other'] },
];

export function detectCategory(text) {
  const t = text.toLowerCase();
  for (const c of CATEGORIES) if (c.words.some((w) => t.includes(w))) return c.id;
  return null;
}

// Returns { amount, qty, category, note } or { error }.
export function parseExpense(raw) {
  const text = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!text) return { error: 'empty' };

  let qty = 0;
  const qtyMatch = text.match(/(\d+)\s*(штук[а-я]*|шт|пакет[а-я]*|пак|pcs|x)(?![a-zа-яё])/iu);
  let rest = text;
  if (qtyMatch) { qty = Number(qtyMatch[1]); rest = rest.replace(qtyMatch[0], ' '); }

  const amountMatch = rest.match(/(\d+(?:[.,]\d{1,2})?)\s*(₾|лари|gel|lari)?/i);
  if (!amountMatch) return { error: 'amount' };
  const amount = Math.round(Number(amountMatch[1].replace(',', '.')) * 100) / 100;
  if (!amount || amount <= 0 || amount > 100000) return { error: 'amount' };
  rest = rest.replace(amountMatch[0], ' ');

  const category = detectCategory(text);
  if (!category) return { error: 'category' };
  const labels = ['продукты', 'продукт', 'еда', 'гигиена', 'праздник', 'плед', 'пледы', 'прочее', 'food', 'hygiene', 'holiday', 'blanket', 'other'];
  rest = rest.split(' ').filter((w, i) => !(i < 3 && labels.includes(w.toLowerCase().replace(/[,.:;]$/, '')))).join(' ');
  const note = rest.replace(/\s+/g, ' ').replace(/^[\s,.:;—-]+|[\s,.:;—-]+$/g, '').slice(0, 120);
  return { amount, qty, category, note };
}

export async function addExpense(e) {
  const item = { id: `exp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, ts: Date.now(), ...e };
  await lpush('expenses', JSON.stringify(item), 2000);
  return item;
}

export async function listExpenses(limit = 2000) {
  return (await lrange('expenses', 0, limit - 1)).map((s) => { try { return JSON.parse(s); } catch { return null; } }).filter(Boolean);
}

export async function undoLast(byId) {
  const [last] = await listExpenses(1);
  if (!last) return null;
  if (byId && String(last.byId) !== String(byId)) return { notYours: last };
  await lpop('expenses');
  return last;
}

export async function getCounter(name) { return Number((await get(`counter:${name}`)) || 0); }
export async function setCounter(name, n) { return set(`counter:${name}`, String(Math.max(0, Math.floor(n)))); }

export async function summary() {
  const list = await listExpenses();
  const byCat = Object.fromEntries(CATEGORIES.map((c) => [c.id, { id: c.id, bought: 0, spent: 0, receipts: [] }]));
  let spent = 0;
  for (const e of list) {
    const c = byCat[e.category] || byCat.other;
    c.bought += e.qty || 0;
    c.spent += e.amount;
    if (e.photo) c.receipts.push(e.id);
    spent += e.amount;
  }
  for (const c of Object.values(byCat)) c.spent = Math.round(c.spent * 100) / 100;
  const last = list.length ? new Date(list[0].ts) : null;
  return {
    items: Object.values(byCat),
    spent: Math.round(spent * 100) / 100,
    packed: await getCounter('packed'),
    delivered: await getCounter('delivered'),
    updated: last ? last.toLocaleDateString('ru-RU', { timeZone: 'Asia/Tbilisi', day: 'numeric', month: 'long' }) : '',
    recent: list.slice(0, 10).map((e) => ({ id: e.id, category: e.category, amount: e.amount, qty: e.qty || 0, note: e.note || '', ts: e.ts, receipt: Boolean(e.photo) })),
  };
}
