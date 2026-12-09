// PRESENTATION — presenter сценария «Шутка» (/joke): исход → текст сообщения.
// Чистые функции: без импортов и бизнес-правил (см. AGENTS.md).

const FORMAT_HINT = 'Формат: /joke или /joke <категория>\nНапример: /joke programming'

export const getJokePresenter = {
    // Текст шутки как есть, на языке источника (FR-2.4)
    singleJoke({text}) {
        return `😄 ${text}`
    },

    // Завязка, пустая строка, развязка
    twoPartJoke({setup, delivery}) {
        return `😄 ${setup}\n\n${delivery}`
    },

    invalidRequest() {
        return `🤔 Не понял запрос.\n${FORMAT_HINT}`
    },

    // category — как её написал пользователь
    categoryNotFound(category) {
        return `❌ Не нашёл шуток в категории «${category}».\n${FORMAT_HINT}`
    },

    jokesUnavailable() {
        return '⚠️ Сервис шуток сейчас недоступен, попробуй позже.'
    },
}
