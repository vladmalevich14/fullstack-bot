import {telegramApiClient} from '../adapters/telegramApiClient.mjs'

// APPLICATION — логика бота: что ответить на сообщение

export const echoMessageUseCase = {
    async execute({chatId, text}) {
        if (!text) return
        await telegramApiClient.sendMessage(chatId, `Ха-ха, я за тобой повторяю: ${text}`)
    },
}
