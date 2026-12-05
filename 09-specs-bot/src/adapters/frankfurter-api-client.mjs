// ADAPTER — работа с Frankfurter API (курсы валют, без авторизации)

const FRANKFURTER_API_URL = 'https://api.frankfurter.dev/v2'

export const frankfurterApiClient = {
    // Курс одной валюты к другой.
    // Успех: { ok: true, date, base, quote, rate }
    // Неизвестная валюта (HTTP 422): { ok: false, unknownCurrency: true, message }
    // Любая другая ошибка HTTP — исключение
    async getRate(from, to) {
        const url = `${FRANKFURTER_API_URL}/rate/${encodeURIComponent(from)}/${encodeURIComponent(to)}`
        const response = await fetch(url, {signal: AbortSignal.timeout(5000)})
        const body = await response.json()

        if (response.status === 422) {
            return {ok: false, unknownCurrency: true, message: body.message}
        }
        if (!response.ok) {
            throw new Error(`Frankfurter responded with HTTP ${response.status}`)
        }
        return {ok: true, date: body.date, base: body.base, quote: body.quote, rate: body.rate}
    },
}
