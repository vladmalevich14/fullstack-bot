import {telegramApiClient} from '../adapters/telegram-api-client.mjs'
import {frankfurterApiClient} from '../adapters/frankfurter-api-client.mjs'

// APPLICATION — конвертация валют по /convert <сумма> <из валюты> <в валюту>

const FORMAT_HINT = 'Формат: /convert <сумма> <из валюты> <в валюту>\nНапример: /convert 100 USD EUR'
const CURRENCY_PATTERN = /^[A-Z]{3}$/

// До 4 знаков после запятой, разряды тысяч через запятую: 1,152.375
const numberFormat = new Intl.NumberFormat('en-US', {maximumFractionDigits: 4})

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

// "invalid currency: XXX,YYY" → "XXX, YYY"
const unknownCurrencies = (message, from, to) => {
    const match = /invalid currency:\s*(.+)/i.exec(message ?? '')
    return match ? match[1].split(',').map((code) => code.trim()).join(', ') : `${from}, ${to}`
}

const buildReply = async (input) => {
    const request = validateRequest(input)
    if (!request) {
        return `🤔 Не понял запрос.\n${FORMAT_HINT}`
    }

    const {amount, from, to} = request
    // Одинаковые валюты: курс 1, внешний сервис не нужен (FR-3.3)
    if (from === to) {
        const formatted = numberFormat.format(amount)
        return `💱 ${formatted} ${from} = ${formatted} ${to}\nКурс 1 ${from} = 1 ${to}`
    }

    let rate
    try {
        rate = await frankfurterApiClient.getRate(from, to)
    } catch (error) {
        console.error('Frankfurter request failed:', error.message)
        return '⚠️ Сервис курсов сейчас недоступен, попробуй позже.'
    }

    if (!rate.ok) {
        return `❌ Не знаю такую валюту (${unknownCurrencies(rate.message, from, to)}).\n${FORMAT_HINT}`
    }

    return [
        `💱 ${numberFormat.format(amount)} ${from} = ${numberFormat.format(amount * rate.rate)} ${to}`,
        `Курс на ${rate.date}: 1 ${from} = ${rate.rate} ${to}`,
    ].join('\n')
}

export const convertCurrencyUseCase = {
    // amount — число; from/to — коды валют в любом регистре. Любое поле может быть null, если не разобрано.
    async execute({chatId, amount, from, to}) {
        await telegramApiClient.sendMessage(chatId, await buildReply({amount, from, to}))
    },
}
