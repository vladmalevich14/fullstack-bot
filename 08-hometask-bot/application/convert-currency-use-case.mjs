import {telegramApiClient} from '../adapters/telegram-api-client.mjs'
import {frankfurterApiClient} from '../adapters/frankfurter-api-client.mjs'

// APPLICATION — /convert <сумма> <валюта>: перевод суммы в доллары США

const TARGET_CURRENCY = 'USD'
const MAX_AMOUNT = 1e12
const AMOUNT_PATTERN = /^\d+([.,]\d+)?$/
const CURRENCY_PATTERN = /^[a-z]{3}$/i

const USAGE = '💱 Формат: /convert <сумма> <валюта>\nНапример: /convert 100 EUR или /convert 2500,50 gbp'

const formatMoney = (value) =>
    new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 2}).format(value)

const formatDate = (isoDate) => isoDate.split('-').reverse().join('.')

const listSupportedCurrencies = async () => {
    try {
        const currencies = await frankfurterApiClient.getCurrencies()
        return `\nДоступные валюты: ${Object.keys(currencies).join(', ')}`
    } catch (error) {
        console.error('convertCurrencyUseCase (currencies list):', error.message)
        return ''
    }
}

const buildReply = async (args) => {
    const parts = args.split(/\s+/).filter(Boolean)
    if (parts.length !== 2) return USAGE

    const [amountText, currencyText] = parts
    if (!AMOUNT_PATTERN.test(amountText)) {
        return `😕 «${amountText}» — не похоже на сумму. Нужно положительное число, например 100 или 99.5.\n\n${USAGE}`
    }
    const amount = Number(amountText.replace(',', '.'))
    if (amount <= 0) return '😕 Сумма должна быть больше нуля.'
    if (amount > MAX_AMOUNT) return '😕 Слишком большая сумма. Давай что-нибудь поскромнее 🙂'

    if (!CURRENCY_PATTERN.test(currencyText)) {
        return `😕 «${currencyText}» — не код валюты. Нужен трёхбуквенный код, например EUR, GBP, JPY.`
    }
    const currency = currencyText.toUpperCase()
    if (currency === TARGET_CURRENCY) {
        return `💵 ${formatMoney(amount)} USD = ${formatMoney(amount)} USD — это и так доллары 🙂`
    }

    try {
        const latest = await frankfurterApiClient.getLatestRate(currency, TARGET_CURRENCY)
        if (!latest) {
            return `🔍 Валюта ${currency} не поддерживается.${await listSupportedCurrencies()}`
        }
        return [
            `💱 ${formatMoney(amount)} ${currency} = ${formatMoney(amount * latest.rate)} USD`,
            '',
            `Курс: 1 ${currency} = ${latest.rate} USD (ЕЦБ на ${formatDate(latest.date)})`,
        ].join('\n')
    } catch (error) {
        console.error('convertCurrencyUseCase:', error.message)
        return '⚠️ Сервис курсов валют сейчас недоступен. Попробуй чуть позже.'
    }
}

export const convertCurrencyUseCase = {
    async execute({chatId, args}) {
        await telegramApiClient.sendMessage(chatId, await buildReply(args.trim()))
    },
}
