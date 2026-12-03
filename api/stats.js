import { get, lrange, persistent } from '../lib/store.js';
import { json } from '../lib/http.js';
import { GOAL_GEL, PACK_PRICE_GEL, PACKS_GOAL, FLITT } from '../lib/config.js';
import purchasesData from '../data/purchases.json' with { type: 'json' };

// Закупки и выдача ведутся вручную в data/purchases.json (по чекам).
function purchases() {
  return purchasesData;
}

// GET /api/stats — всё, что показывает страница.
export default async function handler(req, res) {
  const totalTetri = Number((await get('total_tetri')) || 0);
  const donorsCount = Number((await get('donors_count')) || 0);
  const donors = (await lrange('donors', 0, 19)).map((s) => {
    try { return JSON.parse(s); } catch { return null; }
  }).filter(Boolean);
  const raised = Math.floor(totalTetri / 100);

  return json(res, 200, {
    goal: GOAL_GEL,
    raised,
    packsPaid: Math.min(PACKS_GOAL, Math.floor(raised / PACK_PRICE_GEL)),
    packsGoal: PACKS_GOAL,
    donorsCount,
    donors,
    purchases: purchases(),
    testMode: FLITT.isTest,
    persistent,
  });
}
