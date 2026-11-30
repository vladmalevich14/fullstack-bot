import {timingSafeEqual} from 'node:crypto';
import {Hono} from 'hono';
import {WEBHOOK_SECRET} from '../../token.mjs'
import {telegramCommandRouter} from './telegram-command-router.mjs'

// PRESENTATION — маршруты вебхука Telegram (аналог express.Router()).
// Пути здесь относительные: префикс задаёт тот, кто монтирует роутер через app.route(...)

const TELEGRAM_SECRET_HEADER = 'X-Telegram-Bot-Api-Secret-Token';

// Сравнение за постоянное время, чтобы секрет нельзя было подобрать по времени ответа
const isValidSecret = (value) => {
    if (typeof value !== 'string') return false;
    const received = Buffer.from(value);
    const expected = Buffer.from(WEBHOOK_SECRET);
    return received.length === expected.length && timingSafeEqual(received, expected);
};

export const telegramWebhookRouter = new Hono();

telegramWebhookRouter.post('/', async (c) => {
    if (!isValidSecret(c.req.header(TELEGRAM_SECRET_HEADER))) {
        return c.json({error: 'Unauthorized'}, 401);
    }

    const update = await c.req.json().catch(() => null);
    if (!update) {
        return c.json({error: 'Bad Request'}, 400);
    }

    const message = update.message;
    if (message?.chat?.id) {
        console.log(`<- chat ${message.chat.id}: ${message.text ?? '[не текст]'}`);
        try {
            await telegramCommandRouter.route({chatId: message.chat.id, text: message.text});
        } catch (error) {
            // Отвечаем Telegram 200 даже при ошибке: иначе он будет повторять доставку этого апдейта
            console.error('Failed to handle update:', error.message);
        }
    }

    return c.json({message: 'ok'});
});
