# fullstack-bot

Учебный Telegram-бот на чистом Node.js (ES-модули `.mjs`, без зависимостей, встроенный `fetch`).
Папки `01-…`, `02-…`, `03-…` — последовательные шаги развития. Эталон архитектуры — `03-3-layered -architecture/`;
новый код пишем по нему.

## Архитектура: минимальная трёхслойная

Сознательно упрощённый подход — **не** чистая архитектура. Цель — разделить ответственность (Separation of Concerns)
с минимумом церемоний.

```
<шаг>/
├── index.mjs                        — точка входа: только запуск presentation
├── presentation/<name>.mjs          — вход: откуда приходят события
├── application/<name>.mjs           — логика бота: что делать с событием
└── adapters/<name>.mjs              — внешний мир: Telegram API, HTTP и т.п.
```

### Слои

| Слой | Пример | Отвечает за | Не делает |
|---|---|---|---|
| **presentation** | `telegramWebhookRouter`, `telegramCommandRouter` | Получение входящих событий (webhook), логирование, перевод Telegram-формата в простой объект (`{chatId, text}`), разбор команды и выбор use case | Не решает, что ответить |
| **application** | `getWeatherUseCase` | Бизнес-логика: валидация аргументов, правила и текст ответа (в т.ч. сообщения об ошибках). Метод `execute(...)` | Не знает про формат Telegram update, не вызывает `fetch` напрямую |
| **adapters** | `weatherApiClient` | Все HTTP-вызовы к внешним API, URL, ключи, проверка `response.ok`, таймаут; возвращают простые объекты (или `null` для «не найдено»), при сбое бросают исключение | Не содержит бизнес-логики и не формирует текст для пользователя |

### Направление вызовов

- `presentation → application → adapters`
- `presentation → adapters` — допустимо **только для получения входящих данных** (например, `telegramApiClient.getUpdates`).
- `application` и `adapters` никогда не импортируют `presentation`; `adapters` не импортирует `application`. Циклических импортов нет.

### Правила оформления

- **Без классов.** Каждый модуль — объект-литерал, созданный сразу и экспортированный по имени:
  `export const telegramApiClient = { async sendMessage(chatId, text) { … } }`.
- **Без dependency injection.** Модули импортируют друг друга напрямую (`import {telegramApiClient} from '../adapters/telegram-api-client.mjs'`).
  Никаких конструкторов, фабрик, контейнеров, composition root.
- **Без выделенных entities, интерфейсов, портов, gateway/controller/presenter.** Данные между слоями — простые объекты.
- **Один объект — один файл**, имя файла — имя объекта в kebab-case: `telegramApiClient` → `telegram-api-client.mjs`.
- **Именование:**
  - presentation: `<источник><Тип>`, напр. `telegramPollingServer`
  - application: `<действие>UseCase` с методом `execute`, напр. `getWeatherUseCase` (единственное число — один сценарий)
  - adapters: `<сервис>ApiClient`, методы названы как методы внешнего API, напр. `getUpdates`, `sendMessage`
- Вся работа с внешним API (URL, токен, `fetch`) — только в `adapters`. Константы, нужные одному модулю, живут в этом модуле.
- `index.mjs` запускает HTTP-сервер и регистрирует вебхук и меню команд.

### Как добавлять новое

- Новая команда бота → новый `application/<действие>-use-case.mjs` + строка в `USE_CASES` и `commands` в `presentation/telegram-command-router.mjs` + подсказка в `startUseCase` + C4.
- Новый метод Telegram API → новый метод в `adapters/telegram-api-client.mjs` по аналогии с существующими.
- Новый внешний сервис → новый `adapters/<сервис>-api-client.mjs`.
- Новый источник событий (например, webhook вместо polling) → новый объект в `presentation/`.

## Безопасность

`../token.mjs` в корне содержит токен бота (`TELEGRAM_TOKEN`), `WEBHOOK_SECRET` и `WEATHER_API_KEY`; он в `.gitignore` — не коммитить его и не выводить токен в логи/ответы.
