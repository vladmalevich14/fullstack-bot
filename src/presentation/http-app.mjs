import {Hono} from 'hono';
import {telegramWebhookRouter} from './telegram-webhook-router.mjs'
import {healthRouter} from './health-router.mjs'

// PRESENTATION — HTTP-приложение: общие middleware, подключение роутеров и 404.
// Детали обработки запросов живут в самих роутерах.

const WEBHOOK_PATH = '/telegram/webhook';
const HEALTH_PATH = '/health';

export const httpApp = new Hono();

// Как и в ванильной версии: разрешён только GET, на всё остальное — 405.
// Исключение — вебхук Telegram: туда сервера Telegram шлют апдейты POST-запросом.
httpApp.use('*', async (c, next) => {
    if (c.req.path === WEBHOOK_PATH) {
        return next();
    }
    if (c.req.method !== 'GET') {
        c.header('Allow', 'GET');
        return c.json({error: 'Method Not Allowed'}, 405);
    }
    await next();
});

httpApp.route(WEBHOOK_PATH, telegramWebhookRouter);
httpApp.route(HEALTH_PATH, healthRouter);

httpApp.notFound((c) => c.json({error: 'Not Found'}, 404));
