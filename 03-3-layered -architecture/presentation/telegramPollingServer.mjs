import {telegramApiClient} from '../adapters/telegramApiClient.mjs'
import {echoMessageUseCase} from '../application/echoMessageUseCase.mjs'

// PRESENTATION — принимает входящие сообщения из Telegram и передаёт их в application

export const telegramPollingServer = {
    intervalMs: 5000,
    offset: 0,

    start() {
        setInterval(() => this.poll(), this.intervalMs)
    },

    async poll() {
        const updates = await telegramApiClient.getUpdates(this.offset)
        for (const update of updates) {
            console.log(JSON.stringify(update.message, null, 2))
            // next request asks only for updates after this one; Telegram also drops the confirmed ones
            this.offset = update.update_id + 1

            const message = update.message
            if (!message) continue
            await echoMessageUseCase.execute({chatId: message.chat.id, text: message.text})
        }
    },
}
