import {TELEGRAM_TOKEN, WEBHOOK_SECRET} from '../../token.mjs'

// ADAPTER — работа с Telegram API

const TELEGRAM_API_URL = `https://api.telegram.org/bot${TELEGRAM_TOKEN}`
const REQUEST_TIMEOUT_MS = 10000

// Telegram Bot API принимает и GET, и POST. POST с JSON-телом удобнее:
// параметры не попадают в URL/логи, и не нужно кодировать их в query string.
const callMethod = async (method, params) => {
    const response = await fetch(`${TELEGRAM_API_URL}/${method}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(params),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
    return response.json() // { ok: boolean, result?: ..., description?: string }
}

export const telegramApiClient = {
    async sendMessage(chatId, text) {
        const result = await callMethod('sendMessage', {chat_id: chatId, text})
        if (!result.ok) {
            throw new Error(`Telegram sendMessage failed: ${result.description}`)
        }
        return result.result
    },

    async setWebhook(url) {
        return callMethod('setWebhook', {
            url, // публичный HTTPS-адрес, на который Telegram будет слать апдейты
            allowed_updates: ['message'],
            drop_pending_updates: true,
            secret_token: WEBHOOK_SECRET, // Telegram вернёт его в заголовке каждого апдейта
        })
    },

    // commands: [{command: 'weather', description: '...'}] — меню команд в клиенте Telegram
    async setMyCommands(commands) {
        return callMethod('setMyCommands', {commands})
    },
}
