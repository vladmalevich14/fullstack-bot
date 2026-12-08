// PRESENTATION — presenter сценария «Погода в городе»: исход → текст сообщения.
// Чистые функции: без импортов и бизнес-правил (см. AGENTS.md).

const FORMAT_HINT = 'Формат: /weather <город>\nНапример: /weather Минск'

export const getWeatherPresenter = {
    weather({city, country, localtime, description, temperatureC, feelsLikeC, windKph, humidity}) {
        return [
            `🌤 ${city}, ${country} (${localtime})`,
            `${description}, ${temperatureC}°C (ощущается как ${feelsLikeC}°C)`,
            `Ветер ${windKph} км/ч, влажность ${humidity}%`,
        ].join('\n')
    },

    cityMissing() {
        return `🤔 Не указан город.\n${FORMAT_HINT}`
    },

    cityNotFound(city) {
        return `❌ Не нашёл город «${city}».\n${FORMAT_HINT}`
    },

    weatherUnavailable() {
        return '⚠️ Сервис погоды сейчас недоступен, попробуй позже.'
    },
}
