import {telegramApiClient} from '../adapters/telegram-api-client.mjs'
// Временное исключение application → presentation (только presenter'ы), см. AGENTS.md
import {getCommandListPresenter} from '../presentation/get-command-list-presenter.mjs'

// APPLICATION — ответ по умолчанию: список команд. Текст формирует getCommandListPresenter.

export const getCommandListUseCase = {
    async execute({chatId}) {
        await telegramApiClient.sendMessage(chatId, getCommandListPresenter.commandList())
    },
}
