// ADAPTER — работа с Nager.Date (https://date.nager.at/), государственные праздники, ключ не нужен.
// Возвращает данные, а не текст для пользователя.

const NAGER_DATE_API_URL = 'https://date.nager.at/api/v3'
const REQUEST_TIMEOUT_MS = 5000

const getJson = async (path) => {
    const response = await fetch(`${NAGER_DATE_API_URL}${path}`, {signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)})
    if (!response.ok) {
        throw new Error(`Nager.Date error: HTTP ${response.status} for ${path}`)
    }
    return response.json()
}

export const nagerDateApiClient = {
    // [{countryCode: 'BY', name: 'Belarus'}, ...]
    async getAvailableCountries() {
        return getJson('/AvailableCountries')
    },

    // Праздники на ближайшие 365 дней: [{date, localName, name}, ...]
    async getNextPublicHolidays(countryCode) {
        const holidays = await getJson(`/NextPublicHolidays/${encodeURIComponent(countryCode)}`)
        return holidays.map(({date, localName, name}) => ({date, localName, name}))
    },
}
