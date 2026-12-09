// ADAPTER — работа с Dog CEO API (случайные фото собак, без авторизации)

const DOG_CEO_API_URL = 'https://dog.ceo/api'

export const dogCeoApiClient = {
    // Ссылка на случайное фото собаки.
    // Успех: { imageUrl }
    // Любая ошибка (не 2xx, не JSON, status ≠ success, message — не https-ссылка) — исключение
    async getRandomImage() {
        const response = await fetch(`${DOG_CEO_API_URL}/breeds/image/random`, {
            signal: AbortSignal.timeout(5000),
        })
        const body = await response.json()

        if (!response.ok || body.status !== 'success') {
            throw new Error(`Dog CEO responded with HTTP ${response.status}, status ${body.status}`)
        }
        if (typeof body.message !== 'string' || !body.message.startsWith('https://')) {
            throw new Error('Dog CEO returned an unexpected image URL')
        }
        return {imageUrl: body.message}
    },
}
