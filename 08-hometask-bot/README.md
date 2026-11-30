# 08 — Бот-помощник путешественника

Telegram-бот на Node.js + Hono (webhook через ngrok) с тремя слоями `presentation → application → adapters`.

## Команды

| Команда | Что делает | Источник данных |
|---|---|---|
| `/start` | Приветствие и список команд | — |
| `/weather <город>` | Погода сейчас: температура, «ощущается как», что на небе, влажность, ветер | [WeatherAPI.com](https://www.weatherapi.com/docs/) |
| `/convert <сумма> <валюта>` | Переводит сумму в доллары США по последнему курсу ЕЦБ | [Frankfurter](https://frankfurter.dev/) |
| `/holidays <код страны>` | Пять ближайших государственных праздников страны | [Nager.Date](https://date.nager.at/) |

### Дополнительная команда `/holidays`

`/holidays BY` показывает ближайшие государственные праздники страны по её двухбуквенному коду (ISO 3166-1) и сколько до них дней.
Она дополняет `/weather` и `/convert` для тех, кто планирует поездку: заранее видно, когда в стране выходные, банки и магазины
могут не работать, а билеты подорожают. Данные берутся из бесплатного API Nager.Date без ключа.

## Скриншот диалога

`/start`, `/weather` для двух городов и `/convert` с валютами, которых нет у Frankfurter (EGP, BYN):

![Диалог с ботом: /start, /weather Каир, /weather Александрия, /convert 1000 EGP, /convert 1000 BYN](docs/screenshots/01-start-weather-convert.png)

`/convert 1000 EUR`, `/holidays` с неверным и верным кодом страны, обычный текст и `/weather` по названию страны:

![Диалог с ботом: /convert 1000 EUR, /holidays EN, /holidays DE, произвольный текст, /weather Босния и Герцеговина](docs/screenshots/02-convert-holidays-errors.png)

## Ошибки и некорректный ввод

Бот всегда отвечает понятным сообщением и не падает:

- команда без аргументов (`/weather`, `/convert`, `/holidays`) → подсказка с форматом и примером;
- неизвестный город (WeatherAPI отвечает `400`, код `1006`) → «Не нашёл город…»; слишком длинное название → отказ без запроса к API;
- `/convert`: не число, `0`, отрицательная сумма, `1e99`, слишком большая сумма, не трёхбуквенный код, лишние аргументы → объяснение;
  валюта, которой нет у Frankfurter (`404`, например RUB) → список поддерживаемых валют; `USD` → ответ без запроса к API;
- `/holidays`: не двухбуквенный код или страна не из списка Nager.Date → подсказка;
- сеть недоступна, таймаут (5 с), `5xx`/`401` от внешнего API → «Сервис … сейчас недоступен. Попробуй чуть позже.»;
- неизвестная команда, обычный текст, стикер/фото → подсказка про `/start`;
- любая непредвиденная ошибка логируется, а Telegram получает `200`, чтобы не слать апдейт повторно.

## Структура

```
index.mjs                                   — запуск сервера, setWebhook, setMyCommands
presentation/http-app.mjs                   — Hono-приложение, 405/404
presentation/telegram-webhook-router.mjs    — POST /telegram/webhook, проверка секрета
presentation/telegram-command-router.mjs    — разбор «/команда аргументы» → use case
application/start-use-case.mjs              — /start
application/get-weather-use-case.mjs        — /weather
application/convert-currency-use-case.mjs   — /convert
application/get-holidays-use-case.mjs       — /holidays
application/unknown-input-use-case.mjs      — всё остальное
adapters/telegram-api-client.mjs            — Telegram Bot API
adapters/weather-api-client.mjs             — WeatherAPI.com
adapters/frankfurter-api-client.mjs         — Frankfurter
adapters/nager-date-api-client.mjs          — Nager.Date
docs/c4/*.puml                              — C4: контекст, контейнеры, компоненты, развёртывание
```

## Запуск

`../token.mjs` (в `.gitignore`) должен экспортировать `TELEGRAM_TOKEN`, `WEBHOOK_SECRET` и `WEATHER_API_KEY`.

```bash
npm install
npm run tunnel   # ngrok http 3000
npm start        # WEBHOOK_URL=https://<домен ngrok>/telegram/webhook, если домен другой
```
