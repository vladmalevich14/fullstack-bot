import {WEATHER_API_KEY} from '../../../token.mjs'

// ADAPTER — работа с WeatherAPI.com (текущая погода, нужен API-ключ).
// Ключ передаётся в query string, поэтому URL запроса нигде не логируем.

const WEATHER_API_URL = 'https://api.weatherapi.com/v1'
const LOCATION_NOT_FOUND_CODE = 1006

export const weatherApiClient = {
    // Текущая погода в городе.
    // Успех: { ok: true, location, current }
    // Город не найден (HTTP 400, код 1006): { ok: false, notFound: true }
    // Любая другая ошибка (в т.ч. неверный ключ, 401) — исключение без ключа в тексте
    async getCurrent(city) {
        const params = new URLSearchParams({key: WEATHER_API_KEY, q: city, lang: 'ru'})
        const response = await fetch(`${WEATHER_API_URL}/current.json?${params}`, {
            signal: AbortSignal.timeout(5000),
        })
        const body = await response.json()

        if (response.status === 400 && body.error?.code === LOCATION_NOT_FOUND_CODE) {
            return {ok: false, notFound: true}
        }
        if (!response.ok) {
            throw new Error(`WeatherAPI responded with HTTP ${response.status}, code ${body.error?.code}`)
        }
        return {ok: true, location: body.location, current: body.current}
    },
}
