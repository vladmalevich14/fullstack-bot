import {telegramApiClient} from '../adapters/telegram-api-client.mjs'

// APPLICATION — /start: приветствие и список команд

const GREETING = [
    '👋 Привет! Я бот-помощник путешественника.',
    '',
    'Что я умею:',
    '🌤 /weather <город> — погода сейчас, например: /weather Минск',
    '💱 /convert <сумма> <валюта> — перевести в доллары США, например: /convert 100 EUR',
    '🎉 /holidays <код страны> — ближайшие государственные праздники, например: /holidays BY',
    '',
    'ℹ️ /start — показать эту подсказку ещё раз',
].join('\n')

export const startUseCase = {
    async execute({chatId}) {
        await telegramApiClient.sendMessage(chatId, GREETING)
    },
}
