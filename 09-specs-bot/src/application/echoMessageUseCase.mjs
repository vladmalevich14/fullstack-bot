import {telegramApiClient} from '../adapters/telegramApiClient.mjs'

// APPLICATION — логика бота: что ответить на сообщение

export const echoMessageUseCase = {
    replyDelayMs: 5000,

    execute({chatId, text}) {
        if (!text) return
        // each reply waits on its own, so several messages in one batch all answer ~5s after arrival
        setTimeout(
            () => telegramApiClient.sendMessage(chatId, `Ха-ха, я за тобой повторяю: ${text}`),
            this.replyDelayMs,
        )
    },
}
