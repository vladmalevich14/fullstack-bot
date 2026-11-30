import {telegramApiClient} from '../adapters/telegram-api-client.mjs'
import {weatherApiClient} from '../adapters/weather-api-client.mjs'

// APPLICATION — /weather <город>: текущая погода в городе

const MAX_CITY_LENGTH = 100

const USAGE = '🌤 Укажи город после команды, например:\n/weather Минск\n/weather London'

const formatNumber = (value) => Math.round(value).toString()

const formatWeather = (weather) => {
    const place = [weather.city, weather.country].filter(Boolean).join(', ')
    const windMs = (weather.windKph / 3.6).toFixed(1)
    const localTime = weather.localTime.split(' ')[1] ?? weather.localTime
    return [
        `🌤 Погода: ${place}`,
        '',
        `🌡 Температура: ${formatNumber(weather.tempC)} °C (ощущается как ${formatNumber(weather.feelsLikeC)} °C)`,
        `☁️ На небе: ${weather.condition}`,
        `💧 Влажность: ${weather.humidity}%`,
        `💨 Ветер: ${windMs} м/с`,
        `🕒 Местное время: ${localTime}`,
    ].join('\n')
}

const buildReply = async (city) => {
    if (!city) return USAGE
    if (city.length > MAX_CITY_LENGTH) return `😕 Слишком длинное название города (больше ${MAX_CITY_LENGTH} символов).`

    try {
        const weather = await weatherApiClient.getCurrent(city)
        if (!weather) return `🔍 Не нашёл город «${city}». Проверь написание или попробуй по-английски.`
        return formatWeather(weather)
    } catch (error) {
        console.error('getWeatherUseCase:', error.message)
        return '⚠️ Сервис погоды сейчас недоступен. Попробуй чуть позже.'
    }
}

export const getWeatherUseCase = {
    async execute({chatId, args}) {
        await telegramApiClient.sendMessage(chatId, await buildReply(args.trim()))
    },
}
