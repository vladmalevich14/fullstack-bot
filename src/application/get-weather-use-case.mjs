import {telegramApiClient} from '../adapters/telegram-api-client.mjs'
import {weatherApiClient} from '../adapters/weather-api-client.mjs'
// Временное исключение application → presentation (только presenter'ы), см. AGENTS.md
import {getWeatherPresenter} from '../presentation/get-weather-presenter.mjs'

// APPLICATION — сценарий «Погода в городе»: проверка, запрос погоды, отправка ответа.
// Текст ответа формирует getWeatherPresenter.

const buildReply = async (city) => {
    if (typeof city !== 'string' || !city.trim()) {
        return getWeatherPresenter.cityMissing()
    }

    let weather
    try {
        weather = await weatherApiClient.getCurrent(city)
    } catch (error) {
        console.error('WeatherAPI request failed:', error.message)
        return getWeatherPresenter.weatherUnavailable()
    }

    if (!weather.ok) {
        return getWeatherPresenter.cityNotFound(city)
    }

    // Presenter получает плоские данные сценария, а не формат ответа WeatherAPI
    const {location, current} = weather
    return getWeatherPresenter.weather({
        city: location.name,
        country: location.country,
        localtime: location.localtime,
        description: current.condition.text,
        temperatureC: current.temp_c,
        feelsLikeC: current.feelslike_c,
        windKph: current.wind_kph,
        humidity: current.humidity,
    })
}

export const getWeatherUseCase = {
    // city — название города (может быть из нескольких слов) или null, если не указан
    async execute({chatId, city}) {
        await telegramApiClient.sendMessage(chatId, await buildReply(city))
    },
}
