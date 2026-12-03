import { get, lrange, persistent } from '../lib/store.js';
import { json } from '../lib/http.js';
import { GOAL_GEL, PACK_PRICE_GEL, PACKS_GOAL, FLITT } from '../lib/config.js';
import { sheetSummary } from '../lib/sheet.js';
import config from '../data/purchases.json' with { type: 'json' };

// GET /api/stats — всё, что показывает страница.
// Расходы — из Google-таблицы, которую заполняет Telegram-бот (apps-script/Code.gs); реквизиты Wise/банка — из data/purchases.json.
export default async function handler(req, res) {
  const totalTetri = Number((await get('total_tetri')) || 0);
  const donorsCount = Number((await get('donors_count')) || 0);
  const donors = (await lrange('donors', 0, 19)).map((s) => {
    try { return JSON.parse(s); } catch { return null; }
  }).filter(Boolean);
  const raised = Math.floor(totalTetri / 100);
  const s = (await sheetSummary()) || { items: [], spent: 0, packed: 0, delivered: 0, updated: '', recent: [] };

  return json(res, 200, {
    goal: GOAL_GEL,
    raised,
    packsPaid: Math.min(PACKS_GOAL, Math.floor(raised / PACK_PRICE_GEL)),
    packsGoal: PACKS_GOAL,
    donorsCount,
    donors,
    purchases: {
      updated: s.updated,
      items: s.items,
      spent: s.spent,
      packed: s.packed,
      delivered: s.delivered,
      balance: Math.round((raised - s.spent) * 100) / 100,
      recent: s.recent,
      wise: config.wise || '',
      bank: config.bank || '',
    },
    testMode: FLITT.isTest,
    persistent,
  });
}
