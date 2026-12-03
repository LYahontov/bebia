/**
 * Бот расходов Bebia → таблица «Bebia — расходы». Тот же принцип, что у @na_bare_bot:
 * скрипт раз в минуту забирает сообщения у Telegram и пишет строки в таблицу.
 * Сайт bebia.vercel.app читает эту таблицу и показывает закупки.
 *
 * Как пользоваться ботом:
 *   «450 плед 10 шт» или «продукты 1200 гречка» — записать трату
 *   фото чека с такой подписью                   — трата + чек (ссылка в таблице и на сайте)
 *   «собрано 20», «вручено 12»                   — сколько пакетов собрано / вручено
 *   /pavel или /svetlana                         — один раз, чтобы бот запомнил, кто вы
 *   /itog                                        — итоги
 *   /otmena                                      — удалить свою последнюю запись
 *
 * Защита:
 *   - токен только в Script Properties → BOT_TOKEN, не в коде;
 *   - писать могут только Telegram ID из Script Properties → ALLOWED_IDS («123,456»);
 *     чужим бот отвечает их ID и больше ничего не делает;
 *   - только личные чаты, группы игнорируются;
 *   - одна запись не больше MAX_AMOUNT ₾;
 *   - /otmena не стирает строку, а помечает «отменено» — история видна в отчёте.
 */

// ===== НАСТРОЙКИ =====
const SHEET_ID = '1vVbcRFTreCUd6t_jU5meiRNztFrK42NRKKy2A90g5uw';
const TZ = 'Asia/Tbilisi';
const PEOPLE = { pavel: 'Павел', svetlana: 'Светлана' };
const DATA_SHEET = 'Расходы';
const SUMMARY_SHEET = 'Сводка';
const FIRST_DATA_ROW = 4;
const PACKS_GOAL = 50;
const RECEIPTS_FOLDER = 'Bebia — чеки';
const MAX_AMOUNT = 5000;
const COLS = 8; // A:H, H = Статус
// =====================

const CATEGORIES = [
  { name: 'Продукты', words: ['продукт', 'еда', 'гречк', 'рис', 'масло', 'чай', 'сахар', 'мука', 'макарон', 'консерв', 'хлеб', 'молок', 'яйц', 'сыр', 'курица', 'мяс', 'круп', 'кофе', 'овощ', 'фрукт', 'спар', 'карфур', 'агрохаб', 'никора'] },
  { name: 'Гигиена', words: ['гигиен', 'мыло', 'шампун', 'паст', 'щётк', 'щетк', 'салфет', 'крем'] },
  { name: 'Праздник', words: ['праздн', 'подар', 'сладк', 'конфет', 'мандарин', 'открытк', 'игрушк'] },
  { name: 'Плед', words: ['плед', 'одеял'] },
];
const OTHER = 'Прочее';

const props = PropertiesService.getScriptProperties();
const TOKEN = props.getProperty('BOT_TOKEN');

function poll() {
  if (!TOKEN) { console.error('Нет BOT_TOKEN в Script Properties'); return; }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const offset = Number(props.getProperty('offset') || 0);
    const r = UrlFetchApp.fetch(api_('getUpdates') + '?timeout=0&allowed_updates=' +
      encodeURIComponent('["message"]') + '&offset=' + offset, { muteHttpExceptions: true });
    const data = JSON.parse(r.getContentText());
    if (!data.ok) { console.error('getUpdates: ' + r.getContentText()); return; }
    data.result.forEach(function (update) {
      props.setProperty('offset', String(update.update_id + 1));
      const msg = update.message;
      if (!msg) return;
      try { handleMessage_(msg); } catch (err) { console.error(err); send_(msg.chat.id, '⚠️ Ошибка: ' + err); }
    });
  } finally {
    lock.releaseLock();
  }
}

function handleMessage_(msg) {
  const chatId = msg.chat.id;
  const userId = String(msg.from.id);
  if (msg.chat.type !== 'private') return; // группы и каналы игнорируем
  const allowed = String(props.getProperty('ALLOWED_IDS') || '').split(/[\s,]+/).filter(String);
  if (allowed.indexOf(userId) < 0) {
    console.warn('Чужой пользователь: ' + userId + ' ' + (msg.from.username || ''));
    return send_(chatId, 'Это закрытый бот проекта Bebia. Ваш Telegram ID: ' + userId);
  }
  const text = String(msg.text || msg.caption || '').trim();
  const photo = msg.photo && msg.photo.length ? msg.photo[msg.photo.length - 1].file_id : null;
  const cmd = text.split(/[\s@]/)[0].toLowerCase();

  if (cmd === '/pavel' || cmd === '/svetlana') {
    const name = PEOPLE[cmd.slice(1)];
    const owner = props.getProperty('name:' + name);
    if (owner && owner !== userId) return send_(chatId, 'Имя «' + name + '» уже занято другим аккаунтом.');
    const prev = props.getProperty('user:' + userId);
    if (prev && prev !== name) props.deleteProperty('name:' + prev);
    props.setProperty('user:' + userId, name);
    props.setProperty('name:' + name, userId);
    return send_(chatId, 'Готово, ' + name + '! Пишите траты так: 450 плед 10 шт');
  }

  const who = props.getProperty('user:' + userId);

  if (cmd === '/start' || cmd === '/help') {
    return send_(chatId, (who ? 'Вы: ' + who + '.\n\n' : 'Сначала скажите, кто вы: /pavel или /svetlana\n\n') + HELP_);
  }
  if (!who) return send_(chatId, 'Я вас пока не знаю. Отправьте /pavel или /svetlana');

  if (cmd === '/itog') return send_(chatId, summary_());
  if (cmd === '/otmena') return send_(chatId, undoLast_(who));

  const counter = text.match(/^(собрано|вручено)\s+(\d+)/i);
  if (counter) {
    const key = counter[1].toLowerCase() === 'собрано' ? 'Собрано пакетов' : 'Вручено бабушкам';
    const n = Math.min(Number(counter[2]), PACKS_GOAL);
    setCounter_(key, n);
    return send_(chatId, key + ': ' + n + ' / ' + PACKS_GOAL);
  }

  if (!text && photo) return send_(chatId, 'Добавьте к фото чека подпись, например: 450 плед 10 шт');

  const p = parseExpense_(text);
  if (!p) return send_(chatId, 'Не понял. Напишите сумму и описание, например: 450 плед 10 шт');
  if (p.amount > MAX_AMOUNT) return send_(chatId, 'Сумма больше ' + MAX_AMOUNT + ' ₾ за раз. Разбейте на несколько записей или поправьте таблицу вручную.');

  let receipt = '';
  if (photo) receipt = saveReceipt_(photo, p);

  const sheet = dataSheet_();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const row = nextRow_(sheet);
    sheet.getRange(row, 1, 1, COLS).setValues([[new Date(), who, p.category, p.amount, p.qty || '', p.desc, receipt, '']]);
    sheet.getRange(row, 1).setNumberFormat('dd.MM.yyyy');
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  send_(chatId, '✅ ' + p.category + ': ' + fmt_(p.amount) + ' ₾' + (p.qty ? ' · ' + p.qty + ' шт' : '') +
    (p.desc ? ' · ' + p.desc : '') + (receipt ? ' · чек сохранён' : '') + '\nУдалить: /otmena');
}

/** «450 плед 10 шт», «продукты 1200 гречка», «23,5 мыло». */
function parseExpense_(text) {
  let rest = ' ' + text + ' ';
  let qty = 0;
  const q = rest.match(/\s(\d+)\s*(шт|штук|пакет|пак)[а-я]*(?=[\s,.]|$)/i);
  if (q) { qty = Number(q[1]); rest = rest.replace(q[0], ' '); }
  const a = rest.match(/(\d[\d\s]*(?:[.,]\d{1,2})?)\s*(₾|лари|gel)?/i);
  if (!a) return null;
  const amount = parseFloat(a[1].replace(/\s/g, '').replace(',', '.'));
  if (!(amount > 0)) return null;
  rest = rest.replace(a[0], ' ');
  const lower = text.toLowerCase();
  let category = OTHER;
  for (let i = 0; i < CATEGORIES.length; i++) {
    if (CATEGORIES[i].words.some(function (w) { return lower.indexOf(w) >= 0; })) { category = CATEGORIES[i].name; break; }
  }
  const labels = ['продукты', 'гигиена', 'праздник', 'плед', 'прочее'];
  const desc = rest.split(/\s+/).filter(function (w) { return w && labels.indexOf(w.toLowerCase().replace(/[,.:;]$/, '')) < 0; })
    .join(' ').replace(/^[\s,.:;—-]+|[\s,.:;—-]+$/g, '').toLowerCase();
  return { amount: amount, qty: qty, category: category, desc: desc };
}

function dataSheet_() { return SpreadsheetApp.openById(SHEET_ID).getSheetByName(DATA_SHEET); }

function nextRow_(sheet) {
  const last = sheet.getLastRow();
  if (last < FIRST_DATA_ROW) return FIRST_DATA_ROW;
  const vals = sheet.getRange(FIRST_DATA_ROW, 1, last - FIRST_DATA_ROW + 1, 1).getValues();
  for (let i = vals.length - 1; i >= 0; i--) if (vals[i][0] !== '') return FIRST_DATA_ROW + i + 1;
  return FIRST_DATA_ROW;
}

function rows_() {
  const sheet = dataSheet_();
  const n = nextRow_(sheet) - FIRST_DATA_ROW;
  return n > 0 ? sheet.getRange(FIRST_DATA_ROW, 1, n, COLS).getValues().filter(function (r) { return r[3] !== '' && r[7] !== 'отменено'; }) : [];
}

function setCounter_(key, n) {
  const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SUMMARY_SHEET);
  const vals = sh.getRange(1, 1, sh.getLastRow(), 1).getValues();
  for (let i = 0; i < vals.length; i++) if (vals[i][0] === key) { sh.getRange(i + 1, 2).setValue(n); return; }
}

function counter_(key) {
  const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SUMMARY_SHEET);
  const vals = sh.getRange(1, 1, sh.getLastRow(), 2).getValues();
  for (let i = 0; i < vals.length; i++) if (vals[i][0] === key) return Number(vals[i][1] || 0);
  return 0;
}

function summary_() {
  const rows = rows_();
  const by = {};
  let total = 0;
  rows.forEach(function (r) {
    by[r[2]] = by[r[2]] || { sum: 0, qty: 0 };
    by[r[2]].sum += Number(r[3]); by[r[2]].qty += Number(r[4] || 0); total += Number(r[3]);
  });
  const lines = Object.keys(by).map(function (k) { return '• ' + k + ': ' + fmt_(by[k].sum) + ' ₾' + (by[k].qty ? ' · ' + by[k].qty + ' шт' : ''); });
  return '📊 Bebia\nПотрачено: ' + fmt_(total) + ' ₾\n' + (lines.length ? lines.join('\n') : 'Расходов пока нет') +
    '\n\nСобрано пакетов: ' + counter_('Собрано пакетов') + ' / ' + PACKS_GOAL +
    '\nВручено: ' + counter_('Вручено бабушкам') + ' / ' + PACKS_GOAL;
}

function undoLast_(who) {
  const sheet = dataSheet_();
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    for (let r = nextRow_(sheet) - 1; r >= FIRST_DATA_ROW; r--) {
      const v = sheet.getRange(r, 1, 1, COLS).getValues()[0];
      if (v[1] === who && v[7] !== 'отменено') {
        sheet.getRange(r, 8).setValue('отменено');
        sheet.getRange(r, 1, 1, COLS).setFontLine('line-through').setFontColor('#999999');
        return '🗑 Отменено: ' + v[2] + ', ' + fmt_(v[3]) + ' ₾' + (v[5] ? ' — ' + v[5] : '');
      }
    }
  } finally {
    lock.releaseLock();
  }
  return 'У вас нет записей.';
}

/** Сохраняет фото чека в папку на Диске с доступом по ссылке; возвращает ссылку. */
function saveReceipt_(fileId, p) {
  const f = JSON.parse(UrlFetchApp.fetch(api_('getFile') + '?file_id=' + encodeURIComponent(fileId)).getContentText());
  if (!f.ok) return '';
  const blob = UrlFetchApp.fetch('https://api.telegram.org/file/bot' + TOKEN + '/' + f.result.file_path).getBlob();
  const name = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH-mm') + ' ' + p.category + ' ' + p.amount + '.jpg';
  const file = receiptsFolder_().createFile(blob.setName(name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

function receiptsFolder_() {
  const it = DriveApp.getFoldersByName(RECEIPTS_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(RECEIPTS_FOLDER);
}

const HELP_ = 'Записать трату: 450 плед 10 шт\n' +
  'Категории угадываются по словам: продукты, гигиена, праздник, плед; остальное — «Прочее».\n' +
  'Фото чека с подписью — трата вместе с чеком.\n' +
  'Пакеты: собрано 20, вручено 12\n' +
  'Итоги: /itog\nУдалить свою последнюю запись: /otmena';

function api_(method) { return 'https://api.telegram.org/bot' + TOKEN + '/' + method; }

function send_(chatId, text) {
  const r = UrlFetchApp.fetch(api_('sendMessage'), {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify({ chat_id: chatId, text: text }), muteHttpExceptions: true,
  });
  if (r.getResponseCode() !== 200) console.error('Telegram не принял ответ: ' + r.getContentText());
}

function fmt_(n) { return Number(n || 0).toLocaleString('ru-RU', { maximumFractionDigits: 2 }); }

// ===== ЗАПУСТИТЬ ОДИН РАЗ ИЗ РЕДАКТОРА =====
/** Выберите setup рядом с ▷ Run и нажмите Run. */
function setup() {
  if (!TOKEN) throw new Error('Сначала добавьте BOT_TOKEN: Project Settings → Script Properties');
  console.log(UrlFetchApp.fetch(api_('deleteWebhook') + '?drop_pending_updates=true').getContentText());
  props.deleteProperty('offset');
  UrlFetchApp.fetch(api_('setMyCommands'), {
    method: 'post', contentType: 'application/json',
    payload: JSON.stringify({ commands: [
      { command: 'itog', description: 'Итоги' },
      { command: 'otmena', description: 'Удалить мою последнюю запись' },
      { command: 'pavel', description: 'Я Павел' },
      { command: 'svetlana', description: 'Я Светлана' },
    ] }),
  });
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'poll') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('poll').timeBased().everyMinutes(1).create();
  receiptsFolder_();
  console.log('Таблица: ' + SpreadsheetApp.openById(SHEET_ID).getName());
  console.log('Готово. Бот отвечает в течение минуты.');
}
