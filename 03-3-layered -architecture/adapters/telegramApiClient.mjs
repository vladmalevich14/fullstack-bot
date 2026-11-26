import {TELEGRAM_TOKEN} from '../../token.mjs'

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
}
