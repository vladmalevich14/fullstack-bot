import {telegramApiClient} from '../adapters/telegram-api-client.mjs'

// APPLICATION — ответ по умолчанию: подсказка со списком команд.
// /start в список сознательно не входит (FR-4.1): пользователь уже общается с ботом.

const COMMAND_LIST_TEXT = [
    'Рад буду помочь, выбери команду:',
    '/convert <сумма> <из валюты> <в валюту> — конвертация, например /convert 100 USD EUR',
    '/weather <город> — погода сейчас, например /weather Минск',
].join('\n')

export const getCommandListUseCase = {
    async execute({chatId}) {
        await telegramApiClient.sendMessage(chatId, COMMAND_LIST_TEXT)
    },
}
