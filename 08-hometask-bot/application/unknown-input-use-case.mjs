import {telegramApiClient} from '../adapters/telegram-api-client.mjs'

// APPLICATION — ответ на всё, что бот не понял: неизвестная команда, обычный текст, стикер, фото…

export const unknownInputUseCase = {
    async execute({chatId, text}) {
        const reply = text
            ? '🤔 Не понимаю эту команду. Отправь /start — покажу, что я умею.'
            : '🤔 Я понимаю только текстовые команды. Отправь /start — покажу, что я умею.'
        await telegramApiClient.sendMessage(chatId, reply)
    },
}
