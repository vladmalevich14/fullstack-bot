// PRESENTATION — presenter сценария «Конвертация валют»: исход → текст сообщения.
// Чистые функции: без импортов и бизнес-правил (см. AGENTS.md).

const FORMAT_HINT = 'Формат: /convert <сумма> <из валюты> <в валюту>\nНапример: /convert 100 USD EUR'

// До 4 знаков после запятой, разряды тысяч через запятую: 1,152.375 (FR-3.1)
const numberFormat = new Intl.NumberFormat('en-US', {maximumFractionDigits: 4})

export const convertCurrencyPresenter = {
    // date может отсутствовать: для одинаковых валют курс 1 без обращения к сервису
    converted({amount, from, to, result, rate, date}) {
        const rateLine = date ? `Курс на ${date}: 1 ${from} = ${rate} ${to}` : `Курс 1 ${from} = ${rate} ${to}`
        return `💱 ${numberFormat.format(amount)} ${from} = ${numberFormat.format(result)} ${to}\n${rateLine}`
    },

    invalidRequest() {
        return `🤔 Не понял запрос.\n${FORMAT_HINT}`
    },

    unknownCurrency(codes) {
        return `❌ Не знаю такую валюту (${codes.join(', ')}).\n${FORMAT_HINT}`
    },

    ratesUnavailable() {
        return '⚠️ Сервис курсов сейчас недоступен, попробуй позже.'
    },
}
