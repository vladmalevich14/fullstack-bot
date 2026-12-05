import {telegramApiClient} from '../adapters/telegram-api-client.mjs'

// APPLICATION — приветствие по /start

export const getGreetingUseCase = {
    async execute({chatId, firstName}) {
        const greeting = firstName ? `👋 Привет, ${firstName}!` : '👋 Привет!'
        const text = [
            `${greeting} Я умею конвертировать валюты и показывать погоду.`,
            'Попробуй, например:',
            '/convert 100 USD EUR',
            '/weather Минск',
        ].join('\n')
        await telegramApiClient.sendMessage(chatId, text)
    },
}
