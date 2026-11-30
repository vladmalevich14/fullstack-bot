// ADAPTER — работа с Frankfurter (https://frankfurter.dev/), курсы ЕЦБ, ключ не нужен.
// Возвращает данные, а не текст для пользователя.

const FRANKFURTER_API_URL = 'https://api.frankfurter.dev/v1'
const REQUEST_TIMEOUT_MS = 5000

const getJson = async (url) => {
    const response = await fetch(url, {signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)})
    return {response, body: await response.json().catch(() => null)}
}

export const frankfurterApiClient = {
    // Последний курс: 1 base = rate quote. null — валюта неизвестна (404); исключение — сбой API/сети.
    async getLatestRate(base, quote) {
        const params = new URLSearchParams({base, symbols: quote})
        const {response, body} = await getJson(`${FRANKFURTER_API_URL}/latest?${params}`)

        if (response.status === 404) return null // {"message":"not found"}
        if (!response.ok || typeof body?.rates?.[quote] !== 'number') {
            throw new Error(`Frankfurter error: HTTP ${response.status}, ${body?.message ?? 'bad response'}`)
        }
        return {rate: body.rates[quote], date: body.date}
    },

    // Поддерживаемые валюты: {"EUR": "Euro", ...}
    async getCurrencies() {
        const {response, body} = await getJson(`${FRANKFURTER_API_URL}/currencies`)
        if (!response.ok || !body) {
            throw new Error(`Frankfurter error: HTTP ${response.status}`)
        }
        return body
    },
}
