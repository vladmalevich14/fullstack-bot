// ADAPTER — работа с Useless Facts API (случайные факты, без авторизации)

const USELESS_FACTS_API_URL = 'https://uselessfacts.jsph.pl/api/v2'

export const uselessFactsApiClient = {
    // Случайный факт на английском.
    // Успех: { text }
    // Любая ошибка (не 2xx — в т.ч. 404 обычным текстом, не JSON, пустой text) — исключение
    async getRandomFact() {
        const response = await fetch(`${USELESS_FACTS_API_URL}/facts/random?language=en`, {
            headers: {Accept: 'application/json'},
            signal: AbortSignal.timeout(5000),
        })
        if (!response.ok) {
            throw new Error(`Useless Facts responded with HTTP ${response.status}`)
        }
        const body = await response.json()
        if (typeof body.text !== 'string' || body.text.trim() === '') {
            throw new Error('Useless Facts returned a fact without text')
        }
        return {text: body.text.trim()}
    },
}
