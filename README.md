# ბებია · Bebia

Сайт сбора на 50 подарочных пакетов для бабушек Тбилиси: статичная страница плюс серверные функции Vercel и оплата картой через Flitt (TBC).

## Как устроено

| Путь | Что делает |
|---|---|
| `public/` | Страница (RU/KA), стили, QR-генератор |
| `api/donate` | Создаёт заказ и ссылку на оплату во Flitt |
| `api/flitt-callback` | Получает от Flitt результат оплаты, проверяет подпись и засчитывает платёж один раз |
| `api/return` | Возвращает донора на сайт после оплаты |
| `api/order` | Статус заказа (по нему выбирается шуточное «спасибо») |
| `api/stats` | Сумма, число доноров, бегущая строка, закупки |
| `apps-script/Code.gs` | Telegram-бот расходов на Google Apps Script (как @na_bare_bot): пишет в таблицу «Bebia — расходы» |
| `lib/sheet.js` | Сайт читает эту таблицу (доступ по ссылке, CSV) |
| `data/purchases.json` | Реквизиты Wise/банка для блока «Из-за границы» |

## Переменные окружения (Vercel → Settings → Environment Variables)

| Переменная | Значение |
|---|---|
| `FLITT_MERCHANT_ID` | ID мерчанта из кабинета Flitt. Пока не задан, работает тестовый мерчант 1549901 и деньги не списываются |
| `FLITT_SECRET_KEY` | Платёжный ключ из кабинета Flitt |
| `SITE_URL` | Основной адрес, например `https://bebia.ge` (после подключения домена) |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Появляются сами после подключения Upstash Redis в Vercel → Storage |
| `EXPENSES_SHEET_ID` | Необязательно: ID таблицы расходов, по умолчанию «Bebia — расходы» |
| `GOAL_GEL`, `PACK_PRICE_GEL`, `PACKS_GOAL` | Необязательно: 5000 / 100 / 50 по умолчанию |

## Деплой

1. Vercel → Add New → Project → импорт репозитория `bebia`. Preset: Other, остальное по умолчанию.
2. Storage → Create → Upstash for Redis (бесплатный план) → Connect to project.
3. Redeploy. Тестовый платёж делать на production-адресе (`*.vercel.app`), потому что preview-адреса закрыты защитой Vercel и Flitt не сможет прислать результат.
4. Тестовые карты Flitt: https://docs.flitt.com/api/testing/
5. Домен: Settings → Domains → Add → прописать у регистратора записи, которые покажет Vercel. Затем поменять `SITE_URL`.

## Telegram-бот расходов

Устроен как @na_bare_bot: Google Apps Script раз в минуту забирает сообщения и пишет строки в таблицу.

1. @BotFather → /newbot → токен.
2. Таблица «Bebia — расходы» → Расширения → Apps Script → вставить `apps-script/Code.gs`.
3. Project Settings → Script Properties → `BOT_TOKEN` = токен.
4. Выбрать `setup` → Run, разрешить доступ.
5. Таблица → Настройки доступа → «Все, у кого есть ссылка: читатель» (сайт читает её без ключей).
6. В боте: /pavel или /svetlana, затем `450 плед 10 шт`.

## Локально

```
node dev-server.js   # http://localhost:3000
npm test             # проверка подписи Flitt
```

Без Redis данные живут в памяти и пропадают при перезапуске.
