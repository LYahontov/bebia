(function () {
  'use strict';

  var GOAL = 5000, PACKS = 50;
  var EMOJIS = ['🌸', '☕', '💛', '🤍', '🍯', '🧣', '🎄', '🌿', '🍊', '✨'];
  var CATS = [
    { id: 'food', color: '#CFAE62' },
    { id: 'hygiene', color: '#7AB0BF' },
    { id: 'holiday', color: '#D08B82' },
    { id: 'blanket', color: '#7C8CD0' }
  ];

  function plural(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }

  var T = {
    ru: {
      title: '50 подарочных пакетов для бабушек Тбилиси',
      tagline: 'К Новому году. Каждый лари — в открытом отчёте.',
      label: 'Сумма в лари',
      placeholder: 'Сумма',
      button: 'Помочь',
      of: 'из 5 000 ₾',
      live: 'обновляется вживую',
      stats: function (s) { return s.packsPaid + ' из ' + PACKS + ' пакетов оплачено · ' + s.donorsCount + ' ' + plural(s.donorsCount, 'человек', 'человека', 'человек'); },
      skyline: 'Силуэт старого Тбилиси',
      recent: 'Последние пожертвования',
      anon: 'Аноним',
      signToggle: 'Подписаться в бегущей строке',
      nameLabel: 'Имя (необязательно)',
      emojiLabel: 'Эмодзи',
      authorTitle: 'ОТ АВТОРА',
      author: 'Я живу в Тбилиси и каждый день вижу бабушек во дворах: на скамейке у подъезда, с сумкой из магазина, у окна. Многие из них одни. Хочется, чтобы в этот Новый год к каждой из пятидесяти пришли с подарком, теплом и разговором. Это немного, но забота начинается именно так.',
      sign: '— [Ваше имя]',
      purchases: 'Закупки',
      updated: function (d) { return d ? 'обновлено ' + d : 'закупки начнутся после первых пожертвований'; },
      food: 'Продукты', hygiene: 'Гигиена', holiday: 'Праздник', blanket: 'Тёплый плед',
      bought: 'из 50 куплено',
      spent: function (n) { return 'Потрачено ' + n + ' ₾'; },
      receipt: 'чек',
      recentBuys: 'Последние покупки',
      preview: function (n, e) { return 'В бегущей строке: ' + n + (e ? ' ' + e : ''); },
      thanksTitle: 'Мадлоба! Платёж прошёл',
      other: 'Прочее',
      packed: 'Собрано пакетов', delivered: 'Вручено бабушкам', balance: 'Остаток на счёте',
      otherWays: 'Другие способы',
      qrTitle: 'QR-код',
      qrText: 'Наведите камеру телефона — откроется эта страница с формой оплаты картой.',
      abroadTitle: 'Из-за границы',
      abroadText: 'Перевод через Wise или банковский. Мы вносим такие переводы в отчёт вручную в течение дня.',
      soon: 'Реквизиты появятся здесь в ближайшие дни.',
      city: 'Тбилиси, 2026',
      contacts: 'Вопросы: [контакт]',
      errAmount: 'Введите сумму от 1 до 10 000 ₾',
      errPay: 'Не удалось открыть оплату. Попробуйте ещё раз через минуту.',
      wait: 'Открываем оплату…',
      checking: 'Проверяем платёж…',
      declined: 'Платёж не прошёл. Деньги не списаны — можно попробовать ещё раз.',
      pending: 'Платёж ещё обрабатывается. Он появится в отчёте, как только банк его подтвердит.',
      testMode: 'Тестовый режим: оплата идёт через тестовый терминал Flitt, реальные деньги не списываются.',
      reply: function (a) {
        if (a < 20) return 'Спасибо! ' + a + ' ₾ — это уже чай с сахаром на пару вечеров. Бабушка оценит.';
        if (a < 50) return a + ' ₾ — это хороший чай и повод позвать соседку. Мадлоба!';
        if (a < 100) return a + ' ₾ — полпакета тепла. Бабушка уже ставит чайник.';
        if (a < 200) return 'Целый пакет! Плед, продукты и подарок уже едут к одной бабушке. Генацвале, спасибо!';
        if (a < 500) { var n = Math.floor(a / 100); return 'Это ' + n + ' ' + plural(n, 'пакет', 'пакета', 'пакетов') + '. Бабушки всего двора скажут вам «шени чириме»!'; }
        return a + ' ₾! Теперь вы почётный внук всего Тбилиси.';
      }
    },
    ka: {
      title: '50 საახალწლო საჩუქარი თბილისელი ბებიებისთვის',
      tagline: 'ახალ წლამდე. ვაჩვენებთ, სად მიდის ყოველი თეთრი.',
      label: 'თანხა ლარში',
      placeholder: 'თანხა',
      button: 'დავეხმაროთ',
      of: '5 000 ₾-დან',
      live: 'რეალურ დროში',
      stats: function (s) { return 'დაფინანსებულია ' + s.packsPaid + ' პაკეტი ' + PACKS + '-დან · ' + s.donorsCount + ' შემომწირველი'; },
      skyline: 'ძველი თბილისის სილუეტი',
      recent: 'ბოლო შემოწირულობები',
      anon: 'ანონიმი',
      signToggle: 'სახელის ჩვენება მორბენალ სტრიქონში',
      nameLabel: 'სახელი (არასავალდებულო)',
      emojiLabel: 'ემოჯი',
      authorTitle: 'ავტორისგან',
      author: 'თბილისში ვცხოვრობ და ყოველდღე ვხედავ ჩვენს ბებიებს — სადარბაზოსთან სკამზე, მაღაზიიდან ჩანთით მიმავალს, ფანჯარასთან მჯდომს. ბევრი მათგანი მარტოა. მინდა, ამ ახალ წელს ორმოცდაათივეს ვინმემ მიაკითხოს — საჩუქრით, სითბოთი და საუბრით. ეს ცოტაა, მაგრამ ზრუნვა სწორედ ასე იწყება.',
      sign: '— [თქვენი სახელი]',
      purchases: 'შესყიდვები',
      updated: function (d) { return d ? 'განახლდა ' + d : 'შესყიდვებს პირველი შემოწირულობების შემდეგ დავიწყებთ'; },
      food: 'სურსათი', hygiene: 'ჰიგიენის საშუალებები', holiday: 'სადღესასწაულო', blanket: 'თბილი პლედი',
      bought: 'ცალი 50-დან',
      spent: function (n) { return 'დახარჯულია ' + n + ' ₾'; },
      receipt: 'ჩეკი',
      recentBuys: 'ბოლო შესყიდვები',
      preview: function (n, e) { return 'მორბენალ სტრიქონში: ' + n + (e ? ' ' + e : ''); },
      thanksTitle: 'გმადლობთ! გადახდა წარმატებით შესრულდა',
      other: 'სხვა',
      packed: 'აწყობილი პაკეტები', delivered: 'ბებიებს გადაეცა', balance: 'ანგარიშზე დარჩა',
      otherWays: 'დახმარების სხვა გზები',
      qrTitle: 'QR-კოდი',
      qrText: 'დაასკანერეთ ტელეფონით — გაიხსნება ეს გვერდი, სადაც ბარათით გადახდა შეგიძლიათ.',
      abroadTitle: 'საზღვარგარეთიდან',
      abroadText: 'გადმორიცხეთ Wise-ით ან საბანკო გადარიცხვით. ასეთ შემოწირულობებს ანგარიშგებაში დღის განმავლობაში ხელით ვამატებთ.',
      soon: 'რეკვიზიტები მალე გამოქვეყნდება.',
      city: 'თბილისი, 2026',
      contacts: 'კითხვები: [კონტაქტი]',
      errAmount: 'მიუთითეთ თანხა 1-დან 10 000 ₾-მდე',
      errPay: 'გადახდის გვერდი ვერ გაიხსნა. სცადეთ ერთ წუთში.',
      wait: 'გადახდის გვერდი იხსნება…',
      checking: 'ვამოწმებთ გადახდას…',
      declined: 'გადახდა ვერ განხორციელდა. თანხა არ ჩამოგეჭრათ — შეგიძლიათ თავიდან სცადოთ.',
      pending: 'გადახდა მუშავდება. ანგარიშგებაში გამოჩნდება, როგორც კი ბანკი დაადასტურებს.',
      testMode: 'სატესტო რეჟიმი: გადახდა Flitt-ის სატესტო ტერმინალით ხდება, რეალური თანხა არ ჩამოიჭრება.',
      reply: function (a) {
        if (a < 20) return 'გმადლობთ! ' + a + ' ₾ — ეს უკვე ჩაი და შაქარია რამდენიმე საღამოსთვის.';
        if (a < 50) return a + ' ₾ — კარგი ჩაი და მიზეზი, რომ ბებიამ მეზობელი დაპატიჟოს. დიდი მადლობა!';
        if (a < 100) return a + ' ₾ — ნახევარი პაკეტი სითბო. ბებიამ ჩაიდანი უკვე შემოდგა.';
        if (a < 200) return 'მთელი პაკეტი! პლედი, სურსათი და საჩუქარი უკვე გზაშია ერთი ბებიისკენ. გენაცვალე!';
        if (a < 500) return 'ეს ' + Math.floor(a / 100) + ' პაკეტია! მთელი ეზოს ბებიები გეტყვიან: „შენი ჭირიმე!“';
        return a + ' ₾! ამიერიდან თქვენ მთელი თბილისის საპატიო შვილიშვილი ხართ.';
      }
    }
  };

  var state = { lang: 'ru', stats: null, emoji: '', replyKey: null };
  try { var saved = localStorage.getItem('bebia_lang'); if (saved === 'ka' || saved === 'ru') state.lang = saved; } catch (e) {}

  var $ = function (id) { return document.getElementById(id); };
  function t(k) { return T[state.lang][k]; }
  function fmt(n) { return Number(n || 0).toLocaleString('ru-RU').replace(/,/g, ' '); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function applyLang() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n'));
      if (typeof v === 'string') el.textContent = v;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) { el.placeholder = t(el.getAttribute('data-i18n-placeholder')); });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    document.querySelectorAll('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === state.lang)); });
    if (state.replyKey) showReply(state.replyKey);
    updatePreview();
    render();
  }

  function showReply(key) {
    state.replyKey = key;
    var el = $('reply');
    var ok = typeof key === 'number';
    el.className = ok ? 'reply success' : 'reply';
    el.innerHTML = ok ? '<span class="big" aria-hidden="true">🎉</span><b>' + esc(t('thanksTitle')) + '</b><span>' + esc(t('reply')(key)) + '</span>' : esc(t(key));
    el.hidden = false;
    if (ok) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function buildEmojis() {
    var box = document.querySelector('.emojis');
    EMOJIS.forEach(function (e) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = e; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        state.emoji = state.emoji === e ? '' : e;
        box.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x.textContent === state.emoji)); });
        updatePreview();
      });
      box.appendChild(b);
    });
  }

  function receiptHref(r) { return /^https:\/\//.test(r) ? r : '/api/receipt?id=' + encodeURIComponent(r); }

  function updatePreview() {
    var el = $('signpreview');
    var n = $('dname').value.trim();
    if (!n && !state.emoji) { el.hidden = true; return; }
    el.textContent = t('preview')(n || t('anon'), state.emoji);
    el.hidden = false;
  }

  function render() {
    var s = state.stats || { raised: 0, packsPaid: 0, donorsCount: 0, donors: [], purchases: null };
    $('raised').textContent = fmt(s.raised);
    var pct = Math.min(100, (s.raised / GOAL) * 100);
    $('fill').style.width = pct + '%';
    $('bar').setAttribute('aria-valuemax', String(GOAL));
    $('bar').setAttribute('aria-valuenow', String(s.raised));
    $('stats').textContent = t('stats')(s);
    $('testbar').hidden = !s.testMode;

    // Ticker: real donors only; empty state shows the goal.
    var items = s.donors.length
      ? s.donors.map(function (d) { return esc((d.name || t('anon')) + (d.emoji ? ' ' + d.emoji : '')) + ' · ' + fmt(d.amount) + ' ₾'; })
      : [esc(t('title'))];
    var line = items.map(function (x) { return '<span>' + x + '</span><span class="sep" aria-hidden="true">•</span>'; }).join('');
    $('ticker').innerHTML = line + line + line + line;

    var p = s.purchases || { items: [], packed: 0, delivered: 0, balance: 0, updated: '' };
    var byId = {}; (p.items || []).forEach(function (i) { byId[i.id] = i; });
    $('cards').innerHTML = CATS.map(function (c) {
      var i = byId[c.id] || { bought: 0, spent: 0, receipts: [] };
      var w = Math.min(100, (i.bought / PACKS) * 100);
      var rcs = i.receipts || [];
      var rc = rcs.length ? ' · <a href="' + esc(receiptHref(rcs[0])) + '" target="_blank" rel="noopener">' + t('receipt') + (rcs.length > 1 ? ' (' + rcs.length + ')' : '') + '</a>' : '';
      return '<div class="card"><div class="card-head"><h3>' + t(c.id) + '</h3></div>' +
        '<p class="num">' + i.bought + ' <span>' + t('bought') + '</span></p>' +
        '<div class="mini" style="background:' + c.color + '33"><div style="width:' + w + '%;background:' + c.color + '"></div></div>' +
        '<span class="muted">' + t('spent')(fmt(i.spent)) + rc + '</span></div>';
    }).join('');
    $('packed').textContent = p.packed + ' / ' + PACKS;
    $('delivered').textContent = p.delivered + ' / ' + PACKS;
    $('balance').textContent = fmt(p.balance) + ' ₾';
    $('updated').textContent = t('updated')(p.updated);
    var rec = p.recent || [];
    $('recent').hidden = !rec.length;
    $('recentList').innerHTML = rec.map(function (e) {
      var d = e.date ? String(e.date).slice(0, 5) : new Date(e.ts).toLocaleDateString(state.lang === 'ka' ? 'ka-GE' : 'ru-RU', { day: 'numeric', month: 'short' });
      return '<li><span class="muted">' + esc(d) + '</span><span>' + esc(t(e.category) || e.category) + (e.qty ? ' · ' + e.qty + ' шт' : '') + (e.note ? ' · ' + esc(e.note) : '') + '</span><b>' + fmt(e.amount) + ' ₾</b>' +
        (e.receiptUrl || e.receipt ? '<a href="' + esc(e.receiptUrl || receiptHref(e.id)) + '" target="_blank" rel="noopener">' + t('receipt') + '</a>' : '<span></span>') + '</li>';
    }).join('');
    $('wise').textContent = p.wise || t('soon');
    $('bank').textContent = p.bank || '';
  }

  function loadStats() {
    return fetch('/api/stats', { cache: 'no-store' }).then(function (r) { return r.json(); })
      .then(function (s) { state.stats = s; GOAL = s.goal || GOAL; render(); })
      .catch(function () {});
  }

  function onSubmit(ev) {
    ev.preventDefault();
    var err = $('formerr'); err.hidden = true;
    var amount = parseInt(String($('amount').value).replace(/[^0-9]/g, ''), 10);
    if (!amount || amount < 1 || amount > 10000) { err.textContent = t('errAmount'); err.hidden = false; $('amount').focus(); return; }
    var btn = $('give'); btn.disabled = true;
    showReply('wait');
    fetch('/api/donate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: amount, name: $('dname').value, emoji: state.emoji, lang: state.lang })
    }).then(function (r) { return r.json().then(function (d) { if (!r.ok || !d.checkoutUrl) throw new Error(); return d; }); })
      .then(function (d) {
        try { sessionStorage.setItem('bebia_last', String(amount)); } catch (e) {}
        window.location.href = d.checkoutUrl;
      })
      .catch(function () { $('reply').hidden = true; state.replyKey = null; err.textContent = t('errPay'); err.hidden = false; btn.disabled = false; });
  }

  // After returning from Flitt: wait for the bank's confirmation, then thank.
  function checkReturn() {
    var q = new URLSearchParams(location.search);
    var id = q.get('order');
    if (!id) return;
    history.replaceState(null, '', '/');
    var s = q.get('s'), a = Number(q.get('a'));
    if (s === 'approved' && a) { showReply(a); loadStats(); return; }
    if (s === 'declined' || s === 'expired' || s === 'reversed') { showReply('declined'); return; }
    showReply('checking');
    var tries = 0;
    (function poll() {
      fetch('/api/order?id=' + encodeURIComponent(id), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (o) {
        if (o.status === 'approved') { showReply(Number(o.amount)); loadStats(); return; }
        if (o.status === 'declined' || o.status === 'expired' || o.status === 'reversed') { showReply('declined'); return; }
        if (++tries < 10) setTimeout(poll, 2000); else showReply('pending');
      }).catch(function () { if (++tries < 10) setTimeout(poll, 2000); else showReply('pending'); });
    })();
  }

  function drawQR() {
    if (!window.qrcode) return;
    var qr = window.qrcode(0, 'M');
    qr.addData(location.origin + '/');
    qr.make();
    $('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  }

  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.lang = b.getAttribute('data-lang');
      try { localStorage.setItem('bebia_lang', state.lang); } catch (e) {}
      applyLang();
    });
  });
  $('donate').addEventListener('submit', onSubmit);
  $('dname').addEventListener('input', updatePreview);
  $('amount').addEventListener('input', function (e) { e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 5); });

  buildEmojis();
  applyLang();
  loadStats();
  checkReturn();
  setInterval(function () { if (!document.hidden) loadStats(); }, 10000);
  window.addEventListener('load', drawQR);
})();
