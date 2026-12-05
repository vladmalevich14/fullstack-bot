import {telegramApiClient} from '../adapters/telegram-api-client.mjs'
import {frankfurterApiClient} from '../adapters/frankfurter-api-client.mjs'
// Временное исключение application → presentation (только presenter'ы), см. AGENTS.md
import {convertCurrencyPresenter} from '../presentation/convert-currency-presenter.mjs'

// APPLICATION — сценарий «Конвертация валют»: проверка, курс, расчёт, отправка ответа.
// Текст ответа формирует convertCurrencyPresenter.

const CURRENCY_PATTERN = /^[A-Z]{3}$/

// Бизнес-правила запроса. Вызывающая сторона передаёт то, что смогла разобрать;
// неразобранное приходит как null/undefined и отсекается здесь же.
// Возвращает {amount, from, to} с нормализованными кодами или null, если запрос невалиден.
const validateRequest = ({amount, from, to}) => {
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) return null
    if (typeof from !== 'string' || typeof to !== 'string') return null

    // регистр кода валюты не важен: usd = USD (FR-3)
    const normalizedFrom = from.toUpperCase()
    const normalizedTo = to.toUpperCase()
    if (!CURRENCY_PATTERN.test(normalizedFrom) || !CURRENCY_PATTERN.test(normalizedTo)) return null

    return {amount, from: normalizedFrom, to: normalizedTo}
}

// "invalid currency: XXX,YYY" → ['XXX', 'YYY']
const unknownCurrencies = (message, from, to) => {
    const match = /invalid currency:\s*(.+)/i.exec(message ?? '')
    return match ? match[1].split(',').map((code) => code.trim()) : [from, to]
}

const buildReply = async (input) => {
    const request = validateRequest(input)
    if (!request) {
        return convertCurrencyPresenter.invalidRequest()
    }

    const {amount, from, to} = request
    // Одинаковые валюты: курс 1, внешний сервис не нужен (FR-3.3)
    if (from === to) {
        return convertCurrencyPresenter.converted({amount, from, to, result: amount, rate: 1, date: null})
    }

    let rate
    try {
        rate = await frankfurterApiClient.getRate(from, to)
    } catch (error) {
        console.error('Frankfurter request failed:', error.message)
        return convertCurrencyPresenter.ratesUnavailable()
    }

    if (!rate.ok) {
        return convertCurrencyPresenter.unknownCurrency(unknownCurrencies(rate.message, from, to))
    }

    return convertCurrencyPresenter.converted({
        amount, from, to,
        result: amount * rate.rate,
        rate: rate.rate,
        date: rate.date,
    })
}

export const convertCurrencyUseCase = {
    // amount — число; from/to — коды валют в любом регистре. Любое поле может быть null, если не разобрано.
    async execute({chatId, amount, from, to}) {
        await telegramApiClient.sendMessage(chatId, await buildReply({amount, from, to}))
    },
}
