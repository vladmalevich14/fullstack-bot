import {config} from '../config.mjs'

// ADAPTER — работа с Telegram API

const TELEGRAM_API_URL = `https://api.telegram.org/bot${config.telegramToken}`

export const telegramApiClient = {
    async sendMessage(chatId, text) {
        await fetch(`${TELEGRAM_API_URL}/sendMessage`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({chat_id: chatId, text}),
        })
    },

    // Фото по ссылке: Telegram сам скачивает картинку по photoUrl. Подписи нет.
    // В отличие от sendMessage возвращает результат — по нему use case выбирает ответ.
    // { ok: true } | { ok: false, description } (напр. Telegram не смог скачать картинку); сетевая ошибка — исключение
    async sendPhoto(chatId, photoUrl) {
        const response = await fetch(`${TELEGRAM_API_URL}/sendPhoto`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({chat_id: chatId, photo: photoUrl}),
            signal: AbortSignal.timeout(15000), // Telegram ещё и скачивает картинку — даём больше времени
        })
        const body = await response.json()
        return body.ok === true ? {ok: true} : {ok: false, description: body.description}
    },

    // Telegram Bot API принимает и GET, и POST. POST с JSON-телом удобнее:
    // параметры не попадают в URL/логи, и не нужно кодировать их в query string.
    async setWebhook(url) {
        const response = await fetch(`${TELEGRAM_API_URL}/setWebhook`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                url, // публичный HTTPS-адрес, на который Telegram будет слать апдейты
                allowed_updates: ['message'],
                drop_pending_updates: true,
                secret_token: config.webhookSecret, // Telegram вернёт его в заголовке каждого апдейта
            }),
        })
        return response.json() // { ok: boolean, result?: true, description?: string }
    },
}
