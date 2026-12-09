import {telegramApiClient} from '../adapters/telegram-api-client.mjs'
import {uselessFactsApiClient} from '../adapters/useless-facts-api-client.mjs'
// Временное исключение application → presentation (только presenter'ы), см. AGENTS.md
import {getFactPresenter} from '../presentation/get-fact-presenter.mjs'

// APPLICATION — сценарий «Случайный факт»: запрос факта, отправка ответа.
// Текст ответа формирует getFactPresenter.

const buildReply = async () => {
    try {
        const {text} = await uselessFactsApiClient.getRandomFact()
        return getFactPresenter.fact({text})
    } catch (error) {
        console.error('Useless Facts request failed:', error.message)
        return getFactPresenter.factsUnavailable()
    }
}

export const getFactUseCase = {
    async execute({chatId}) {
        await telegramApiClient.sendMessage(chatId, await buildReply())
    },
}
