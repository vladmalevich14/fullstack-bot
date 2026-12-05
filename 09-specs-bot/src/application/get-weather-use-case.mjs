import {telegramApiClient} from '../adapters/telegram-api-client.mjs'
import {weatherApiClient} from '../adapters/weather-api-client.mjs'

// APPLICATION — текущая погода по /weather <город>

const FORMAT_HINT = 'Формат: /weather <город>\nНапример: /weather Минск'

const buildReply = async (city) => {
    if (typeof city !== 'string' || !city.trim()) {
        return `🤔 Не указан город.\n${FORMAT_HINT}`
    }

    let weather
    try {
        weather = await weatherApiClient.getCurrent(city)
    } catch (error) {
        console.error('WeatherAPI request failed:', error.message)
        return '⚠️ Сервис погоды сейчас недоступен, попробуй позже.'
    }

    if (!weather.ok) {
        return `❌ Не нашёл город «${city}».\n${FORMAT_HINT}`
    }

    const {location, current} = weather
    return [
        `🌤 ${location.name}, ${location.country} (${location.localtime})`,
        `${current.condition.text}, ${current.temp_c}°C (ощущается как ${current.feelslike_c}°C)`,
        `Ветер ${current.wind_kph} км/ч, влажность ${current.humidity}%`,
    ].join('\n')
}

export const getWeatherUseCase = {
    // city — название города (может быть из нескольких слов) или null, если не указан
    async execute({chatId, city}) {
        await telegramApiClient.sendMessage(chatId, await buildReply(city))
    },
}
