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
| **presentation** | `telegramPollingServer` | Получение входящих событий (polling, таймеры, `offset`), логирование, перевод Telegram-формата в простой объект (`{chatId, text}`) и вызов use case | Не решает, что ответить |
| **application** | `echoMessageUseCase` | Бизнес-логика: правила и текст ответа. Метод `execute(...)` | Не знает про формат Telegram update, не вызывает `fetch` напрямую |
| **adapters** | `telegramApiClient` | Все HTTP-вызовы к внешним API (`getUpdates`, `sendMessage`), URL, токен, формат запросов (`chat_id` и т.п.) | Не содержит бизнес-логики |

### Направление вызовов

- `presentation → application → adapters`
- `presentation → adapters` — допустимо **только для получения входящих данных** (например, `telegramApiClient.getUpdates`).
- `application` и `adapters` никогда не импортируют `presentation`; `adapters` не импортирует `application`. Циклических импортов нет.

### Правила оформления

- **Без классов.** Каждый модуль — объект-литерал, созданный сразу и экспортированный по имени:
  `export const telegramApiClient = { async sendMessage(chatId, text) { … } }`.
- **Без dependency injection.** Модули импортируют друг друга напрямую (`import {telegramApiClient} from '../adapters/telegramApiClient.mjs'`).
  Никаких конструкторов, фабрик, контейнеров, composition root.
- **Без выделенных entities, интерфейсов, портов, gateway/controller/presenter.** Данные между слоями — простые объекты.
- **Один объект — один файл**, имя файла совпадает с именем объекта (camelCase).
- **Именование:**
  - presentation: `<источник><Тип>`, напр. `telegramPollingServer`
  - application: `<действие>UseCase` с методом `execute`, напр. `echoMessageUseCase` (единственное число — один сценарий)
  - adapters: `<сервис>ApiClient`, методы названы как методы внешнего API, напр. `getUpdates`, `sendMessage`
- Вся работа с внешним API (URL, токен, `fetch`) — только в `adapters`. Константы, нужные одному модулю, живут в этом модуле.
- `index.mjs` только импортирует presentation-объект и запускает его.

### Как добавлять новое

- Новая команда/реакция бота → новый `application/<действие>UseCase.mjs`; presentation решает, какой use case вызвать.
- Новый метод Telegram API → новый метод в `adapters/telegramApiClient.mjs` по аналогии с существующими.
- Новый внешний сервис → новый `adapters/<сервис>ApiClient.mjs`.
- Новый источник событий (например, webhook вместо polling) → новый объект в `presentation/`.

## Безопасность

`../token.mjs` в корне содержит токен бота (`TELEGRAM_TOKEN`) — не коммитить его изменения и не выводить токен в логи/ответы.
