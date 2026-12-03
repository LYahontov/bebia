import { json, bodyOf } from '../lib/http.js';
import { log } from '../lib/log.js';
import { TOKEN, webhookSecret, allowedUsers, tg, reply, esc } from '../lib/telegram.js';
import { CATEGORIES, parseExpense, addExpense, undoLast, summary, setCounter } from '../lib/expenses.js';
import { get } from '../lib/store.js';
import { aiEnabled, transcribeVoice, aiParseExpense } from '../lib/ai.js';
import { siteUrl, PACKS_GOAL } from '../lib/config.js';

const catName = (id) => (CATEGORIES.find((c) => c.id === id) || {}).ru || id;
const money = (n) => Number(n).toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + ' ₾';

const HELP = [
  '<b>Расходы Bebia</b>',
  'Одно сообщение — одна покупка: категория, сумма, по желанию количество и описание.',
  '',
  '<code>плед 10 шт 450</code>',
  '<code>продукты 1200 гречка, масло, чай</code>',
  '<code>гигиена 25шт 380</code>',
  '<code>праздник 300 мандарины</code>',
  '',
  'Категории: продукты, гигиена, праздник, плед, прочее (пакеты, доставка).',
  'Фото чека с такой подписью — расход вместе с чеком, чек появится на сайте.',
  '',
  '<code>собрано 20</code> — сколько пакетов собрано',
  '<code>вручено 12</code> — сколько вручено бабушкам',
  '/itog — итоги',
  '/undo — отменить свою последнюю запись',
  '/myid — ваш Telegram ID',
  ...(aiEnabled ? ['', 'Можно голосом или своими словами: «купила десять пледов за четыреста пятьдесят».'] : []),
].join('\n');

async function totalsText() {
  const s = await summary();
  const raised = Math.floor(Number((await get('total_tetri')) || 0) / 100);
  const lines = s.items.filter((i) => i.spent || i.bought).map((i) => `${catName(i.id)}: ${money(i.spent)}${i.bought ? ` · ${i.bought} шт` : ''}`);
  return [
    '<b>Итоги</b>',
    `Собрано денег: ${money(raised)}`,
    `Потрачено: ${money(s.spent)}`,
    `Остаток: ${money(raised - s.spent)}`,
    '',
    ...(lines.length ? lines : ['Расходов пока нет']),
    '',
    `Пакетов собрано: ${s.packed} / ${PACKS_GOAL}`,
    `Вручено: ${s.delivered} / ${PACKS_GOAL}`,
  ].join('\n');
}

export default async function handler(req, res) {
  if (!TOKEN) return json(res, 503, { error: 'TELEGRAM_BOT_TOKEN is not set' });

  // GET /api/telegram?setup=1 registers this endpoint as the bot's webhook.
  if (req.method === 'GET') {
    if ((req.query || {}).setup !== '1') return json(res, 200, { ok: true });
    try {
      const url = `${siteUrl(req)}/api/telegram`;
      await tg('setWebhook', { url, secret_token: webhookSecret(), allowed_updates: ['message'], drop_pending_updates: true });
      await tg('setMyCommands', { commands: [{ command: 'itog', description: 'Итоги' }, { command: 'undo', description: 'Отменить последнюю запись' }, { command: 'help', description: 'Как вносить расходы' }] });
      log('telegram.webhook_set', { url });
      return json(res, 200, { ok: true, webhook: url });
    } catch (e) {
      log('telegram.webhook_error', { message: e.message });
      return json(res, 502, { error: e.message });
    }
  }

  if (req.headers['x-telegram-bot-api-secret-token'] !== webhookSecret()) {
    log('telegram.bad_secret');
    return json(res, 401, { error: 'secret' });
  }

  const msg = bodyOf(req).message;
  if (!msg || !msg.chat) return json(res, 200, { ok: true });
  const chatId = msg.chat.id;
  const fromId = String(msg.from?.id || '');
  const users = allowedUsers();

  try {
    if (String(msg.text || '').startsWith('/myid')) {
      await reply(chatId, `Ваш Telegram ID: <code>${fromId}</code>`);
      return json(res, 200, { ok: true });
    }
    if (!users.has(fromId)) {
      log('telegram.not_allowed', { fromId });
      await reply(chatId, `Этот бот ведёт расходы проекта Bebia, доступ только у команды.\nВаш Telegram ID: <code>${fromId}</code>\nПередайте его администратору.`);
      return json(res, 200, { ok: true });
    }
    const who = users.get(fromId);
    let text = String(msg.text || msg.caption || '').trim();
    let fromVoice = false;
    if (msg.voice) {
      if (!aiEnabled) { await reply(chatId, 'Голосовые пока не подключены. Напишите текстом, например: <code>плед 10 шт 450</code>'); return json(res, 200, { ok: true }); }
      if (msg.voice.duration > 60) { await reply(chatId, 'Голосовое до минуты, пожалуйста: одна покупка — одно сообщение.'); return json(res, 200, { ok: true }); }
      text = await transcribeVoice(msg.voice.file_id);
      fromVoice = true;
      log('telegram.voice', { fromId, chars: text.length });
    }
    const photo = Array.isArray(msg.photo) && msg.photo.length ? msg.photo[msg.photo.length - 1].file_id : null;
    const cmd = text.toLowerCase().split(/\s+/)[0].replace(/@.*/, '');

    if (!text && photo) { await reply(chatId, 'Добавьте к фото чека подпись, например: <code>плед 10 шт 450</code>'); }
    else if (['/start', '/help', 'помощь'].includes(cmd)) { await reply(chatId, HELP); }
    else if (['/itog', '/sum', 'итог', 'итоги'].includes(cmd)) { await reply(chatId, await totalsText()); }
    else if (['/undo', 'отмена', 'отменить'].includes(cmd)) {
      const r = await undoLast(fromId);
      if (!r) await reply(chatId, 'Записей нет.');
      else if (r.notYours) await reply(chatId, `Последнюю запись внёс(ла) ${esc(r.notYours.by)}, отменить её может только автор.`);
      else { log('expense.undone', { id: r.id, by: who }); await reply(chatId, `Отменено: ${catName(r.category)}, ${money(r.amount)}${r.note ? ` · ${esc(r.note)}` : ''}`); }
    }
    else if (/^(собрано|вручено|\/packed|\/delivered)$/.test(cmd)) {
      const n = Number((text.match(/\d+/) || [])[0]);
      if (!Number.isFinite(n)) await reply(chatId, 'Укажите число, например: <code>собрано 20</code>');
      else {
        const key = /собрано|packed/.test(cmd) ? 'packed' : 'delivered';
        await setCounter(key, Math.min(n, PACKS_GOAL));
        log('counter.set', { key, n, by: who });
        await reply(chatId, `${key === 'packed' ? 'Собрано пакетов' : 'Вручено бабушкам'}: ${Math.min(n, PACKS_GOAL)} / ${PACKS_GOAL}`);
      }
    }
    else {
      let p = parseExpense(text);
      if ((p.error || fromVoice) && aiEnabled && text) {
        try { const a = await aiParseExpense(text); if (!a.error || p.error) p = a; } catch (e) { log('telegram.ai_error', { message: e.message }); }
      }
      if (p.error) {
        const why = { amount: 'Не нашёл сумму.', category: 'Не понял категорию.', empty: 'Пустое сообщение.' }[p.error];
        await reply(chatId, `${fromVoice ? `Услышал: «${esc(text)}»\n` : ''}${why}\n\n${HELP}`);
      } else {
        const e = await addExpense({ ...p, by: who, byId: fromId, photo });
        log('expense.added', { id: e.id, category: e.category, amount: e.amount, qty: e.qty, by: who, photo: Boolean(photo) });
        await reply(chatId, `${fromVoice ? `Услышал: «${esc(text)}»\n` : ''}✓ ${catName(e.category)}: ${money(e.amount)}${e.qty ? ` · ${e.qty} шт` : ''}${e.note ? ` · ${esc(e.note)}` : ''}${photo ? ' · чек приложен' : ''}\nОтменить: /undo`);
      }
    }
  } catch (e) {
    log('telegram.error', { message: e.message, fromId });
    try { await reply(chatId, 'Что-то пошло не так, запись не сохранена. Попробуйте ещё раз.'); } catch {}
  }
  return json(res, 200, { ok: true });
}
