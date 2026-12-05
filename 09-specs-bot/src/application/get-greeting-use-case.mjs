import {telegramApiClient} from '../adapters/telegram-api-client.mjs'
// Временное исключение application → presentation (только presenter'ы), см. AGENTS.md
import {getGreetingPresenter} from '../presentation/get-greeting-presenter.mjs'

// APPLICATION — сценарий «Приветствие» (/start). Текст формирует getGreetingPresenter.

export const getGreetingUseCase = {
    async execute({chatId, firstName}) {
        await telegramApiClient.sendMessage(chatId, getGreetingPresenter.greeting(firstName))
    },
}
