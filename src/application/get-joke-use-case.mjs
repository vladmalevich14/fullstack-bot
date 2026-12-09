import {telegramApiClient} from '../adapters/telegram-api-client.mjs'
import {jokeApiClient} from '../adapters/joke-api-client.mjs'
// Временное исключение application → presentation (только presenter'ы), см. AGENTS.md
import {getJokePresenter} from '../presentation/get-joke-presenter.mjs'

// APPLICATION — сценарий «Шутка»: проверка категории, запрос шутки, отправка ответа.
// Текст ответа формирует getJokePresenter.

const ANY_CATEGORY = 'Any'
// Категория — одно слово латиницей. Заодно не даёт подменить путь запроса («..», «/», «?»)
const CATEGORY_PATTERN = /^[a-z]+$/i

const buildReply = async (category) => {
    // Без категории — шутка из любой (FR-2.2)
    const hasCategory = typeof category === 'string' && category.trim() !== ''
    const requested = hasCategory ? category.trim() : null

    // Лишние слова после категории — формат не распознан (FR-2.5)
    if (requested && /\s/.test(requested)) {
        return getJokePresenter.invalidRequest()
    }
    // Не латиница (programming,pun, «программирование») — таких категорий нет, сервис не спрашиваем
    if (requested && !CATEGORY_PATTERN.test(requested)) {
        return getJokePresenter.categoryNotFound(requested)
    }

    let joke
    try {
        // Регистр не важен (FR-2.1): JokeAPI сам сравнивает категории без учёта регистра
        joke = await jokeApiClient.getJoke(requested ?? ANY_CATEGORY)
    } catch (error) {
        console.error('JokeAPI request failed:', error.message)
        return getJokePresenter.jokesUnavailable()
    }

    if (!joke.ok) {
        // Для «любой категории» шутки должны быть всегда — если нет, это сбой сервиса
        return requested ? getJokePresenter.categoryNotFound(requested) : getJokePresenter.jokesUnavailable()
    }

    return joke.type === 'twopart'
        ? getJokePresenter.twoPartJoke({setup: joke.setup, delivery: joke.delivery})
        : getJokePresenter.singleJoke({text: joke.text})
}

export const getJokeUseCase = {
    // category — текст после команды как есть или null, если не указан
    async execute({chatId, category}) {
        await telegramApiClient.sendMessage(chatId, await buildReply(category))
    },
}
