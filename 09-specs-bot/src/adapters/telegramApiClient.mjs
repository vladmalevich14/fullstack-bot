import {TELEGRAM_TOKEN, WEBHOOK_SECRET} from '../../../token.mjs'

// ADAPTER — работа с Telegram API

const TELEGRAM_API_URL = `https://api.telegram.org/bot${TELEGRAM_TOKEN}`

export const telegramApiClient = {
    async getUpdates(offset) {
        const response = await fetch(`${TELEGRAM_API_URL}/getUpdates?offset=${offset}`)
        const {result} = await response.json()
        return result
    },

    async sendMessage(chatId, text) {
        await fetch(`${TELEGRAM_API_URL}/sendMessage`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({chat_id: chatId, text}),
        })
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
                secret_token: WEBHOOK_SECRET, // Telegram вернёт его в заголовке каждого апдейта
            }),
        })
        return response.json() // { ok: boolean, result?: true, description?: string }
    },
}
