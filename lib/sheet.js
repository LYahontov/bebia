// Expenses from the Google Sheet that the Telegram bot (Apps Script) fills in.
// The sheet must be viewable by link; it is read as CSV, no keys needed.
import { log } from './log.js';

export const SHEET_ID = process.env.EXPENSES_SHEET_ID || '1vVbcRFTreCUd6t_jU5meiRNztFrK42NRKKy2A90g5uw';

const CAT_IDS = { 'продукты': 'food', 'гигиена': 'hygiene', 'праздник': 'holiday', 'плед': 'blanket', 'тёплый плед': 'blanket', 'прочее': 'other' };

export function parseCsv(text) {
  const rows = []; let row = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const num = (s) => {
  const t = String(s || '').replace(/[\s ₾]/g, '');
  if (!t) return 0;
  // "1 234,50" (ru) or "1,234.50" (en)
  const n = /,\d{1,2}$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  return Number(n) || 0;
};

async function csv(sheet, range) {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&headers=0&sheet=${encodeURIComponent(sheet)}&range=${range}`;
  const res = await fetch(url, { redirect: 'follow' });
  const text = await res.text();
  if (!res.ok || text.startsWith('<')) throw new Error(`sheet ${sheet}: ${res.status} (is it shared by link?)`);
  return parseCsv(text);
}

let cache = { at: 0, data: null };

export async function sheetSummary() {
  if (cache.data && Date.now() - cache.at < 30000) return cache.data;
  try {
    const rows = (await csv('Расходы', 'A4:H2000')).filter((r) => num(r[3]) > 0 && String(r[7] || '').trim().toLowerCase() !== 'отменено');
    const counters = await csv('Сводка', 'A1:B3');
    const counter = (name) => num((counters.find((r) => r[0] === name) || [])[1]);

    const byCat = Object.fromEntries(['food', 'hygiene', 'holiday', 'blanket', 'other'].map((id) => [id, { id, bought: 0, spent: 0, receipts: [] }]));
    let spent = 0;
    const list = rows.map((r) => {
      const category = CAT_IDS[String(r[2] || '').trim().toLowerCase()] || 'other';
      const e = { date: r[0], by: r[1], category, amount: num(r[3]), qty: Math.floor(num(r[4])), note: r[5] || '', receipt: (String(r[6] || '').split(/\s+/).find((u) => /^https:\/\/drive\.google\.com\//.test(u)) || '') };
      const c = byCat[category];
      c.spent += e.amount; c.bought += e.qty; spent += e.amount;
      if (e.receipt) c.receipts.unshift(e.receipt);
      return e;
    });
    for (const c of Object.values(byCat)) c.spent = Math.round(c.spent * 100) / 100;
    const data = {
      source: 'sheet',
      items: Object.values(byCat),
      spent: Math.round(spent * 100) / 100,
      packed: counter('Собрано пакетов'),
      delivered: counter('Вручено бабушкам'),
      updated: list.length ? list[list.length - 1].date : '',
      recent: list.slice(-10).reverse().map((e) => ({ date: e.date, category: e.category, amount: e.amount, qty: e.qty, note: e.note, receiptUrl: e.receipt })),
    };
    cache = { at: Date.now(), data };
    return data;
  } catch (e) {
    log('sheet.error', { message: e.message });
    return cache.data;
  }
}
