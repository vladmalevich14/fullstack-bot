// ADAPTER — работа с JokeAPI (случайные шутки, без авторизации)

const JOKE_API_URL = 'https://v2.jokeapi.dev'
// «No matching joke found»: неизвестная категория или в ней нет безопасных шуток
const NO_MATCHING_JOKE_CODE = 106

const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== ''

export const jokeApiClient = {
    // Случайная безопасная шутка из категории (Any — из любой).
    // Успех: { ok: true, type: 'single', text } | { ok: true, type: 'twopart', setup, delivery }
    // Шуток не найдено (error: true, code 106): { ok: false, notFound: true }
    // Любая другая ошибка (не 2xx, internalError, не JSON, неизвестный формат) — исключение
    async getJoke(category) {
        const url = `${JOKE_API_URL}/joke/${encodeURIComponent(category)}?safe-mode`
        const response = await fetch(url, {signal: AbortSignal.timeout(5000)})
        const body = await response.json()

        if (body.error === true && body.internalError !== true && body.code === NO_MATCHING_JOKE_CODE) {
            return {ok: false, notFound: true}
        }
        if (!response.ok || body.error !== false) {
            throw new Error(`JokeAPI responded with HTTP ${response.status}, code ${body.code}`)
        }
        if (body.type === 'single' && isNonEmptyString(body.joke)) {
            return {ok: true, type: 'single', text: body.joke}
        }
        if (body.type === 'twopart' && isNonEmptyString(body.setup) && isNonEmptyString(body.delivery)) {
            return {ok: true, type: 'twopart', setup: body.setup, delivery: body.delivery}
        }
        throw new Error(`JokeAPI returned an unexpected joke format: type ${body.type}`)
    },
}
