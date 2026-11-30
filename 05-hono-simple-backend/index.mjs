import { randomBytes, timingSafeEqual } from 'node:crypto';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { TELEGRAM_TOKEN, WEBHOOK_SECRET } from '../token.mjs'

const PORT = Number(process.env.PORT) || 3000;
const WEBHOOK_PATH = '/telegram/webhook';
// Заглушка: замените на реальный публичный HTTPS-адрес (например, от ngrok)
const WEBHOOK_URL = process.env.WEBHOOK_URL ?? `https://reforest-case-reprocess.ngrok-free.dev${WEBHOOK_PATH}`;

const TELEGRAM_SECRET_HEADER = 'X-Telegram-Bot-Api-Secret-Token';

// Сравнение за постоянное время, чтобы секрет нельзя было подобрать по времени ответа
const isValidSecret = (value) => {
  if (typeof value !== 'string') return false;
  const received = Buffer.from(value);
  const expected = Buffer.from(WEBHOOK_SECRET);
  return received.length === expected.length && timingSafeEqual(received, expected);
};

const technologies = [
  { id: 1, name: 'JavaScript', category: 'language' },
  { id: 2, name: 'TypeScript', category: 'language' },
  { id: 3, name: 'Node.js', category: 'runtime' },
  { id: 4, name: 'HTTP', category: 'protocol' },
  { id: 5, name: 'PostgreSQL', category: 'database' },
  { id: 6, name: 'Docker', category: 'devops' },
  { id: 7, name: 'React', category: 'frontend' },
];

const schedule = [
  { id: 1, date: '2026-12-01', topic: 'JavaScript: замыкания и this' },
  { id: 2, date: '2026-12-03', topic: 'Node.js: модуль http' },
  { id: 3, date: '2026-12-05', topic: 'HTTP: методы и статус-коды' },
  { id: 4, date: '2026-12-08', topic: 'TypeScript: базовые типы' },
  { id: 5, date: '2026-12-10', topic: 'PostgreSQL: SELECT и JOIN' },
  { id: 6, date: '2026-12-15', topic: 'Docker: образы и контейнеры' },
  { id: 7, date: '2026-12-20', topic: 'React: компоненты и состояние' },
];

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const isValidDate = (value) => datePattern.test(value) && !Number.isNaN(Date.parse(value));

const app = new Hono();

// Как и в ванильной версии: разрешён только GET, на всё остальное — 405.
// Исключение — вебхук Telegram: туда сервера Telegram шлют апдейты POST-запросом.
app.use('*', async (c, next) => {
  if (c.req.path === WEBHOOK_PATH) {
    return next();
  }
  if (c.req.method !== 'GET') {
    c.header('Allow', 'GET');
    return c.json({ error: 'Method Not Allowed' }, 405);
  }
  await next();
});

app.get('/echo', (c) => {
  const value = c.req.query('value');

  if (value === undefined) {
    return c.json({ error: 'Query parameter "value" is required' }, 400);
  }

  return c.json({ value });
});

app.get('/technologies', (c) => c.json(technologies));

app.get('/schedule', (c) => {
  const from = c.req.query('from');
  const to = c.req.query('to');

  if (from !== undefined && !isValidDate(from)) {
    return c.json({ error: 'Query parameter "from" must be a date in YYYY-MM-DD format' }, 400);
  }

  if (to !== undefined && !isValidDate(to)) {
    return c.json({ error: 'Query parameter "to" must be a date in YYYY-MM-DD format' }, 400);
  }

  if (from !== undefined && to !== undefined && from > to) {
    return c.json({ error: '"from" must not be later than "to"' }, 400);
  }

  // Даты в формате YYYY-MM-DD можно сравнивать как строки
  const filtered = schedule.filter(
    (item) => (from === undefined || item.date >= from) && (to === undefined || item.date <= to),
  );

  return c.json(filtered);
});

app.post(WEBHOOK_PATH, (c)=> {
  if (!isValidSecret(c.req.header(TELEGRAM_SECRET_HEADER))) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  console.log('webhook123');
  return c.json({ message: 'ok' });
})

app.notFound((c) => c.json({ error: 'Not Found' }, 404));

serve({ fetch: app.fetch, port: PORT }, async (info) => {
  console.log(`Server is running on http://localhost:${info.port}`);

  try {
    // Telegram Bot API принимает и GET, и POST. POST с JSON-телом удобнее:
    // параметры не попадают в URL/логи, и не нужно кодировать их в query string.
    const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/setWebhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: WEBHOOK_URL, // публичный HTTPS-адрес, на который Telegram будет слать апдейты
        allowed_updates: ['message'],
        drop_pending_updates: true,
        secret_token: WEBHOOK_SECRET, // Telegram вернёт его в заголовке каждого апдейта
      }),
    });
    const result = await response.json(); // { ok: boolean, result?: true, description?: string }

    if (!result.ok) {
      console.error(`setWebhook failed: ${result.description}`);
      return;
    }
    console.log(`Webhook set: ${WEBHOOK_URL}`);
  } catch (error) {
    console.error('setWebhook request error:', error);
  }
});
