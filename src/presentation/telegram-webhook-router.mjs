import {timingSafeEqual} from 'node:crypto';
import {Hono} from 'hono';
import {config} from '../config.mjs'
import {getGreetingUseCase} from '../application/get-greeting-use-case.mjs'
import {convertCurrencyUseCase} from '../application/convert-currency-use-case.mjs'
import {getWeatherUseCase} from '../application/get-weather-use-case.mjs'
import {getJokeUseCase} from '../application/get-joke-use-case.mjs'
import {getDogPhotoUseCase} from '../application/get-dog-photo-use-case.mjs'
import {getFactUseCase} from '../application/get-fact-use-case.mjs'
import {getCommandListUseCase} from '../application/get-command-list-use-case.mjs'

// PRESENTATION — маршруты вебхука Telegram (аналог express.Router()).
// Пути здесь относительные: префикс задаёт тот, кто монтирует роутер через app.route(...)

const TELEGRAM_SECRET_HEADER = 'X-Telegram-Bot-Api-Secret-Token';

const AMOUNT_PATTERN = /^\d+(?:[.,]\d+)?$/;

// Разбор формата команды Telegram — забота presentation. Что разобрать не удалось — null:
// проверку бизнес-правил и ответ «Не понял запрос» делает use case.

// ['12,5', 'eur', 'rub'] → {amount: 12.5, from: 'eur', to: 'rub'}
const parseConvertArgs = (args) => {
    if (args.length > 3) return {amount: null, from: null, to: null}; // лишние слова — формат не распознан
    const [rawAmount, from = null, to = null] = args;
    const amount = AMOUNT_PATTERN.test(rawAmount ?? '') ? Number(rawAmount.replace(',', '.')) : null;
    return {amount, from, to};
};

// Новая команда = новая строка здесь + новый use case (NFR-5).
// Каждая строка переводит слова сообщения в данные, которые ждёт use case.
// Всё, чего нет в таблице, уходит в ответ по умолчанию.
const COMMAND_ROUTES = {
    '/start': ({chatId, firstName}) => getGreetingUseCase.execute({chatId, firstName}),
    '/convert': ({chatId, args}) => convertCurrencyUseCase.execute({chatId, ...parseConvertArgs(args)}),
    // город — весь текст после команды, может быть из нескольких слов (FR-2.1)
    '/weather': ({chatId, args}) => getWeatherUseCase.execute({chatId, city: args.join(' ') || null}),
    // категория — весь текст после команды; «одно слово» проверяет use case (FR-2.1, FR-2.5)
    '/joke': ({chatId, args}) => getJokeUseCase.execute({chatId, category: args.join(' ') || null}),
    // слова после команды игнорируются (FR-2)
    '/dog': ({chatId}) => getDogPhotoUseCase.execute({chatId}),
    // слова после команды игнорируются (05-fact.md, FR-2)
    '/fact': ({chatId}) => getFactUseCase.execute({chatId}),
};
const DEFAULT_ROUTE = ({chatId}) => getCommandListUseCase.execute({chatId});

// Сравнение за постоянное время, чтобы секрет нельзя было подобрать по времени ответа
const isValidSecret = (value) => {
    if (typeof value !== 'string') return false;
    const received = Buffer.from(value);
    const expected = Buffer.from(config.webhookSecret);
    return received.length === expected.length && timingSafeEqual(received, expected);
};

// "  /Convert@MyBot   12,5  eur rub " → {command: '/convert', args: ['12,5', 'eur', 'rub']}
const parseCommand = (text) => {
    const words = (text ?? '').trim().split(/\s+/).filter(Boolean);
    const [first = '', ...args] = words;
    const command = first.startsWith('/') ? first.split('@')[0].toLowerCase() : '';
    return {command, args};
};

export const telegramWebhookRouter = new Hono();

telegramWebhookRouter.post('/', async (c) => {
    if (!isValidSecret(c.req.header(TELEGRAM_SECRET_HEADER))) {
        return c.json({error: 'Unauthorized'}, 401);
    }

    // Дальше всегда отвечаем 200, иначе Telegram будет слать тот же апдейт повторно (NFR-1)
    try {
        const update = await c.req.json();
        const message = update.message;
        if (!message) {
            return c.json({message: 'ok'}); // edited_message и т.п. — игнорируем (FR-1.4)
        }

        const chatId = message.chat.id;
        const {command, args} = parseCommand(message.text);
        const route = COMMAND_ROUTES[command] ?? DEFAULT_ROUTE;
        // Не ждём use case: внешние сервисы могут отвечать до 5 с, а Telegram должен получить 200 сразу.
        // Ошибки логируем, не роняя сервер.
        route({chatId, args, firstName: message.from?.first_name})
            .catch((error) => console.error('Failed to handle message:', error));
    } catch (error) {
        console.error('Failed to handle update:', error);
    }

    return c.json({message: 'ok'});
});
