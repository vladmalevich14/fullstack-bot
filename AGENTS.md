# fullstack-bot

Учебный Telegram-бот на Node.js (ES-модули `.mjs`, встроенный `fetch`, HTTP-сервер на Hono).
Принимает апдейты по вебхуку, команды: `/start`, `/convert`, `/weather`, `/joke`, `/dog`, `/fact`, на всё остальное — список команд.
Деплой — Render.com по `render.yaml`.

## Архитектура: минимальная трёхслойная

Сознательно упрощённый подход — **не** чистая архитектура. Цель — разделить ответственность (Separation of Concerns)
с минимумом церемоний.

```
src/
├── index.mjs                      — точка входа: запуск HTTP-сервера и регистрация вебхука
├── config.mjs                     — конфигурация из переменных окружения (единственное место, где читается process.env)
├── presentation/<name>.mjs        — вход и представление: HTTP-роутеры, разбор команд, presenter'ы (тексты ответов)
├── application/<name>.mjs         — use case'ы: что делать с событием
└── adapters/<name>.mjs            — внешний мир: Telegram API, Frankfurter, WeatherAPI, JokeAPI, Dog CEO, Useless Facts
docs/
├── specs/                         — спецификации команд (ТЗ)
├── use-cases/user/                — use case диаграммы (бизнес-сценарии, PlantUML)
└── c4/                            — C4: context, container, компоненты по сценариям, deployment dev/prod
```

### Слои

| Слой | Пример | Отвечает за | Не делает |
|---|---|---|---|
| **presentation** | `httpApp`, `telegramWebhookRouter`, `healthRouter`, `convertCurrencyPresenter` | Приём HTTP-запросов (webhook, `/health`), проверка секрета, логирование, разбор команды Telegram в простой объект (`{chatId, amount, from, to}`; неразобранное — `null`) и вызов use case. Presenter'ы: текст ответа по исходу сценария | Не решает, что ответить, и не валидирует бизнес-правила |
| **application** | `convertCurrencyUseCase` | Бизнес-сценарий: проверка входных полей, правила, обращения к adapters, кому и что отправить. Текст берёт у presenter'а и отправляет сам. Метод `execute(...)` | Не знает про формат Telegram update и синтаксис команд, не формирует текст ответа, не вызывает `fetch` напрямую |
| **adapters** | `telegramApiClient`, `frankfurterApiClient` | Все HTTP-вызовы к внешним API (`sendMessage`, `setWebhook`, `getRate`…), URL, ключи, формат запросов (`chat_id` и т.п.), разбор ответов и кодов ошибок | Не содержит бизнес-логики и текстов для пользователя |

### Правило зависимостей (направление импортов)

- `presentation → application → adapters`.
- `index.mjs → presentation, adapters` — точка входа поднимает сервер и вызывает `telegramApiClient.setWebhook`.
- `config.mjs` импортируют только те, кому нужны значения (adapters, роутер вебхука, `index.mjs`).
- `application → presentation` — **временное исключение только для presenter'ов**: use case импортирует свой presenter
  напрямую. Других импортов presentation из application нет. Цель — убрать исключение (см. «Planned evolution»).
- `adapters` никогда не импортируют `presentation` и `application`. Presenter'ы ничего не импортируют.
  Циклических импортов нет.

### Правила оформления

- **Без классов.** Каждый модуль — объект-литерал, созданный сразу и экспортированный по имени:
  `export const telegramApiClient = { async sendMessage(chatId, text) { … } }`.
  Hono-роутеры — экземпляры `new Hono()`, экспортированные так же по имени.
- **Без dependency injection.** Модули импортируют друг друга напрямую
  (`import {telegramApiClient} from '../adapters/telegram-api-client.mjs'`).
  Никаких конструкторов, фабрик, контейнеров, composition root.
- **Без выделенных entities, интерфейсов, портов, gateway/controller.** Данные между слоями — простые объекты.
- **Presenter — только строки.** Объект presentation, который превращает исход сценария в строку: эмодзи, формулировки,
  форматирование чисел, подсказка формата команды. Чистые функции: без состояния, без импортов (кроме встроенных
  `Intl` и т. п.), не вызывает adapters, не содержит бизнес-правил. Use case вызывает presenter, получает строку и
  сам отправляет её через `telegramApiClient` — сценарий «кому и сколько сообщений» остаётся в use case.
  Presenter получает плоские данные сценария, а не сырой ответ внешнего API.
- **Один объект — один файл.** Имена файлов — всегда в **kebab-case** (`telegram-api-client.mjs`, `get-weather-use-case.mjs`),
  имя файла соответствует имени объекта (`telegramApiClient` → `telegram-api-client.mjs`). Объект — в camelCase.
- **Именование объектов:**
  - presentation (вход): `<источник><Тип>`, напр. `telegramWebhookRouter`, `healthRouter`, `httpApp`
  - presenter: `<сценарий>Presenter` — то же имя сценария, что у use case (`getWeatherUseCase` ↔ `getWeatherPresenter`);
    методы названы по исходам сценария, напр. `convertCurrencyPresenter.converted(data)`, `.invalidRequest()`,
    `.unknownCurrency(codes)`, `.ratesUnavailable()`
  - application: `<действие>UseCase` с методом `execute`, напр. `getWeatherUseCase` (единственное число — один сценарий)
  - adapters: `<сервис>ApiClient`, методы названы как методы/ресурсы внешнего API, напр. `sendMessage`, `getRate`
- **Разбор ввода — в presentation, проверка — в use case.** Presentation переводит формат своего канала (слова
  команды Telegram, `12,5` → `12.5`, `@имя_бота`) в типизированные поля и вызывает use case, напр.
  `convertCurrencyUseCase.execute({chatId, amount, from, to})`. Что разобрать не удалось — передаёт как `null`,
  **не** решает само, что запрос ошибочный. Use case проверяет поля вместе с остальными бизнес-правилами
  и сам отвечает «Не понял запрос» (текст — от presenter'а). Use case не принимает «сырые» строки аргументов:
  так его можно вызвать из любого входа (webhook, REST), передав те же поля.
- Вся работа с внешним API (URL, ключ, `fetch`, таймаут) — только в `adapters`. Константы, нужные одному модулю,
  живут в этом модуле.
- **Не-текстовый ответ (фото и т. п.) отправляет use case.** Что отправить — картинку или текст — бизнес-решение
  сценария, поэтому оно в use case: он берёт ссылку из adapter'а и вызывает `telegramApiClient.sendPhoto(chatId, url)`.
  Presenter фото не формирует (это не строка) — он отдаёт только тексты, в т. ч. тексты ошибок.
  Методы Telegram, по исходу которых use case выбирает ответ (`sendPhoto`), возвращают `{ok, description}`,
  а не глотают ошибку.
- **Правило «одно слово» и формат аргумента проверяет use case.** Если аргумент необязательный (`/joke [категория]`),
  роутер передаёт весь текст после команды или `null` (как у `/weather`), а не флаг «невалидно»: `null` уже значит
  «не указано», и presentation не решает, что запрос ошибочный.
- Значение, которое уходит в путь URL внешнего API, use case заранее ограничивает безопасным алфавитом
  (для `/joke` — только латиница), adapter дополнительно кодирует его `encodeURIComponent`.
- Ошибки внешних сервисов: adapter бросает исключение (без секретов в тексте) или возвращает `{ok: false, …}`
  для ожидаемых исходов; use case ловит и выбирает исход presenter'а («сервис недоступен»).

### Конфигурация и секреты

- Все значения окружения читаются только в `src/config.mjs`; остальной код импортирует `config`.
- Обязательные переменные (`TELEGRAM_TOKEN`, `WEBHOOK_SECRET`, `WEATHER_API_KEY`, `PUBLIC_URL`) проверяются при
  импорте `config.mjs`: если чего-то нет — приложение падает на старте с понятной ошибкой. `PORT` — необязательная.
- Локально: `.env` и `.env.local` (оба в `.gitignore`), шаблон с описанием переменных — `.env.example` (в git).
  Новая переменная → добавить в `config.mjs`, `.env.example` и `render.yaml` (`sync: false`).
- На Render секреты задаются в Dashboard (Environment или Secret File `.env`), в репозитории их нет.
- Не коммитить `.env*` (кроме `.env.example`), не выводить токен и ключи в логи и ответы пользователю.

### HTTP-маршруты

- `POST /telegram/webhook` — апдейты Telegram; без верного `X-Telegram-Bot-Api-Secret-Token` → 401, иначе всегда 200.
- `GET /health` → `200 {"status":"ok"}`: только показывает, что процесс жив. Без секретов и без обращений
  к внешним сервисам. Используется как `healthCheckPath` на Render.
- Остальные методы кроме GET → 405, неизвестные пути → 404.

### Решения дизайн-ревью: /joke и /dog

Что не было описано в спецификациях `docs/specs/03-joke.md` и `04-dog.md` и как решено:

| Вопрос | Решение |
|---|---|
| Какие категории `/joke` допустимы | Список не хардкодим — проверяет JokeAPI (работают и алиасы, напр. `coding`). Use case пропускает только одно слово из латинских букв; иначе сразу «Не нашёл шуток в категории «X»» без запроса к API (`programming,pun`, `..`, кириллица) |
| Как отличить «нет шуток» от сбоя JokeAPI | `error: true` + `code: 106` → «Не нашёл шуток в категории». Всё остальное (`internalError`, другие коды, не-2xx, 429, не-JSON, неизвестный `type`, пустые поля) → «Сервис шуток недоступен». 106 без категории (Any) — тоже «недоступен» |
| Как показывать категорию в ошибке | Как её написал пользователь (`/joke Foo` → «Foo») |
| Оформление шутки | `😄 ` перед текстом в обоих видах; у `twopart` между завязкой и развязкой пустая строка |
| Как отправить фото `/dog` | Use case вызывает `sendPhoto` со ссылкой Dog CEO, Telegram сам скачивает картинку. Без подписи. Без повторов |
| Когда ответ Dog CEO считается сбоем | Не 2xx, не-JSON, `status !== 'success'`, `message` — не https-ссылка → «Сервис с фото собак недоступен» |
| Когда «Не получилось отправить фото» | `sendPhoto` вернул `ok: false` или сетевая ошибка при вызове Telegram |
| Список команд и приветствие | Список — в прежнем стиле (тире «—», без `/start`) плюс строки `/joke` и `/dog`. Приветствие — текст из FR-3 `04-dog.md` |
| Адреса JokeAPI и Dog CEO | Константы в своих adapters (как у Frankfurter / WeatherAPI), не в config. Отказ сервиса проверяем временной правкой адреса локально |
| Таймауты | 5 с на запрос к JokeAPI и Dog CEO, как у остальных adapters |

### Решения дизайн-ревью: /fact

Спецификация `docs/specs/05-fact.md` (задание со звёздочкой) написана нами; решения:

| Вопрос | Решение |
|---|---|
| Аргументы | Не поддерживаем: слова после `/fact` игнорируются, как у `/dog`. «Факт дня» (`/facts/today`) не нужен — он одинаков для всех в течение суток |
| Язык | Всегда `language=en` явно: у Useless Facts есть ещё `de`, без параметра язык не гарантирован. Без перевода |
| Когда ответ считается сбоем | Не 2xx (в т.ч. `404 page not found` обычным текстом), не-JSON, пустой или отсутствующий `text` → «Сервис фактов недоступен» |
| Оформление | `💡 ` + текст, без источника и ссылок |
| Имена | `uselessFactsApiClient.getRandomFact()`, `getFactUseCase`, `getFactPresenter` (`fact`, `factsUnavailable`) |
| Адрес сервиса и таймаут | Константа в adapter'е, 5 с |

### Как добавлять новое

Цепочка для новой команды: спецификация в `docs/specs` → use case диаграмма в `docs/use-cases/user` →
компонентная диаграмма сценария `docs/c4/03-component-<сценарий>.puml` (дизайн-ревью) → реализация → ревью кода →
ручная проверка в Telegram.

- Новая команда бота → новый use case в `src/application` + его presenter в `src/presentation`;
  новая строка в `COMMAND_ROUTES` роутера (разбор аргументов). Команда — в тексте `getCommandListPresenter`
  и `getGreetingPresenter`. На C4 — своя диаграмма компонентов и блок в обзоре `03-component.puml`.
- Новый метод Telegram API → новый метод в `telegramApiClient`.
- Новый внешний сервис → новый `src/adapters/<сервис>-api-client.mjs`; внешняя система — на context/container/deployment.
- Новый HTTP-маршрут или источник событий → новый роутер в `src/presentation`, монтируется в `httpApp`.

## Деплой

- `render.yaml` (Blueprint): `pnpm install --frozen-lockfile`, старт `node --env-file-if-exists=/etc/secrets/.env src/index.mjs`,
  `healthCheckPath: /health`.
- Render деплоит ветку `week2` (Settings → Branch); автодеплой на каждый push в неё.
- `buildFilter.ignoredPaths` — изменения только в `docs/` и `*.md` не пересобирают сервис.
- Локально: `pnpm tunnel` (ngrok, его адрес → `PUBLIC_URL`), затем `pnpm start`. Для разработки — отдельный
  тестовый бот: у бота один вебхук, локальный запуск перехватит апдейты у продакшна.

## Planned evolution

Что сознательно упрощено сейчас и куда двигаться дальше:

1. **Output port вместо прямого импорта presenter'а.** Убрать исключение `application → presentation`: use case
   объявляет, какие исходы он сообщает (порт), а presenter реализует его. Направление зависимостей станет строго
   внутрь, к application.
2. **Инверсия зависимостей для adapters.** Use case зависит от порта («получить курс», «отправить сообщение»), а не от
   конкретного `frankfurterApiClient` / `telegramApiClient`; связывание — в точке входа (composition root).
   Это позволит подменять сервисы и тестировать use case без сети.
3. **Тесты.** Unit-тесты use case'ов и presenter'ов (чистые функции), затем — роутера на уровне HTTP.
4. **Отделение сообщения от канала.** Use case возвращает исход/ответ, а отправку делает канал — тогда тот же
   сценарий можно отдать через REST или другой мессенджер.
5. **Наблюдаемость.** Структурированные логи, расширенный health (`/ready` с проверкой зависимостей — отдельно от
   `/health`, который остаётся простым).
