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
├── presentation/<name>.mjs          — вход: откуда приходят события (<name> — kebab-case)
├── application/<name>.mjs           — логика бота: что делать с событием
└── adapters/<name>.mjs              — внешний мир: Telegram API, HTTP и т.п.
```

### Слои

| Слой | Пример | Отвечает за | Не делает |
|---|---|---|---|
| **presentation** | `telegramPollingServer` | Получение входящих событий (polling, таймеры, `offset`), логирование, перевод Telegram-формата в простой объект (`{chatId, amount, from, to}`; неразобранное — `null`) и вызов use case | Не решает, что ответить, и не валидирует бизнес-правила |
| **application** | `echoMessageUseCase` | Бизнес-логика: проверка входных полей, правила и текст ответа. Метод `execute(...)` | Не знает про формат Telegram update и синтаксис команд, не вызывает `fetch` напрямую |
| **adapters** | `telegramApiClient` | Все HTTP-вызовы к внешним API (`getUpdates`, `sendMessage`), URL, токен, формат запросов (`chat_id` и т.п.) | Не содержит бизнес-логики |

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
- **Один объект — один файл.** Имена файлов — всегда в **kebab-case** (`telegram-api-client.mjs`, `get-weather-use-case.mjs`),
  имя файла соответствует имени объекта (`telegramApiClient` → `telegram-api-client.mjs`). Сам объект и его экспорт
  остаются в camelCase. Это правило относится ко всем новым и переименуемым файлам (в т.ч. к `.mjs` в `src/`).
- **Именование объектов:**
  - presentation: `<источник><Тип>`, напр. `telegramPollingServer`
  - application: `<действие>UseCase` с методом `execute`, напр. `echoMessageUseCase` (единственное число — один сценарий)
  - adapters: `<сервис>ApiClient`, методы названы как методы внешнего API, напр. `getUpdates`, `sendMessage`
- **Разбор ввода — в presentation, проверка — в use case.** Presentation переводит формат своего канала (слова
  команды Telegram, `12,5` → `12.5`, `@имя_бота`) в типизированные поля и вызывает use case, напр.
  `convertCurrencyUseCase.execute({chatId, amount, from, to})`. Что разобрать не удалось — передаёт как `null`,
  **не** решает само, что запрос ошибочный. Use case проверяет поля вместе с остальными бизнес-правилами
  (`amount > 0`, код валюты из 3 букв, регистр не важен) и сам отвечает «Не понял запрос». Use case не принимает
  «сырые» строки аргументов: так его можно вызвать из любого входа (webhook, REST), передав те же поля.
- Вся работа с внешним API (URL, токен, `fetch`) — только в `adapters`. Константы, нужные одному модулю, живут в этом модуле.
- `src/index.mjs` только импортирует presentation-объект и запускает его.

### Как добавлять новое

- Новая команда/реакция бота → новый `src/application`; presentation решает, какой use case вызвать.
- Новый метод Telegram API → новый метод в `src/adapters` по аналогии с существующими.
- Новый внешний сервис → новый `src/adapters`.
- Новый источник событий (например, webhook вместо polling) → новый объект в `src/presentation`.

## Безопасность

`../token.mjs` в корне содержит токен бота (`TELEGRAM_TOKEN`) — не коммитить его изменения и не выводить токен в логи/ответы.
