import {startUseCase} from '../application/start-use-case.mjs'
import {getWeatherUseCase} from '../application/get-weather-use-case.mjs'
import {convertCurrencyUseCase} from '../application/convert-currency-use-case.mjs'
import {getHolidaysUseCase} from '../application/get-holidays-use-case.mjs'
import {unknownInputUseCase} from '../application/unknown-input-use-case.mjs'

// PRESENTATION — разбор текста сообщения на команду и аргументы и выбор use case.
// Что ответить, решает use case.

const USE_CASES = {
    start: startUseCase,
    help: startUseCase,
    weather: getWeatherUseCase,
    convert: convertCurrencyUseCase,
    holidays: getHolidaysUseCase,
}

// "/weather@MyBot  Нью-Йорк" → {command: 'weather', args: 'Нью-Йорк'}
const COMMAND_PATTERN = /^\/([a-z_]+)(?:@\w+)?(?:\s+([\s\S]*))?$/i

const parseCommand = (text) => {
    const match = COMMAND_PATTERN.exec(text?.trim() ?? '')
    if (!match) return null
    return {command: match[1].toLowerCase(), args: match[2] ?? ''}
}

export const telegramCommandRouter = {
    // Меню команд в клиенте Telegram (setMyCommands)
    commands: [
        {command: 'start', description: 'Приветствие и список команд'},
        {command: 'weather', description: 'Погода сейчас: /weather Минск'},
        {command: 'convert', description: 'В доллары США: /convert 100 EUR'},
        {command: 'holidays', description: 'Ближайшие праздники: /holidays BY'},
    ],

    async route({chatId, text}) {
        const parsed = parseCommand(text)
        const useCase = parsed && USE_CASES[parsed.command]
        if (!useCase) {
            await unknownInputUseCase.execute({chatId, text})
            return
        }
        await useCase.execute({chatId, args: parsed.args})
    },
}
