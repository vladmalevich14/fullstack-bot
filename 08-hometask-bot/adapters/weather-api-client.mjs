import {WEATHER_API_KEY} from '../../token.mjs'

// ADAPTER — работа с WeatherAPI.com (https://www.weatherapi.com/docs/)
// Возвращает данные, а не текст для пользователя.

const WEATHER_API_URL = 'https://api.weatherapi.com/v1'
const REQUEST_TIMEOUT_MS = 5000
const LOCATION_NOT_FOUND_CODE = 1006 // {"error":{"code":1006,"message":"No matching location found."}}

export const weatherApiClient = {
    // Текущая погода. null — город не найден; исключение — сбой API/сети.
    async getCurrent(city) {
        const params = new URLSearchParams({key: WEATHER_API_KEY, q: city, lang: 'ru'})
        const response = await fetch(`${WEATHER_API_URL}/current.json?${params}`, {
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        })

        if (!response.ok) {
            const body = await response.json().catch(() => null)
            if (body?.error?.code === LOCATION_NOT_FOUND_CODE) return null
            // ключ сюда не попадает: только статус и код ошибки
            throw new Error(`WeatherAPI error: HTTP ${response.status}, code ${body?.error?.code ?? 'unknown'}`)
        }

        const {location, current} = await response.json()
        return {
            city: location.name,
            region: location.region,
            country: location.country,
            localTime: location.localtime,
            tempC: current.temp_c,
            feelsLikeC: current.feelslike_c,
            condition: current.condition.text,
            humidity: current.humidity,
            windKph: current.wind_kph,
        }
    },
}
