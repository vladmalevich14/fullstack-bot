// PRESENTATION — presenter сценария «Случайный факт» (/fact): исход → текст сообщения.
// Чистые функции: без импортов и бизнес-правил (см. AGENTS.md).

export const getFactPresenter = {
    // Текст факта как есть, на языке источника, без ссылок (FR-2.2, FR-2.3)
    fact({text}) {
        return `💡 ${text}`
    },

    factsUnavailable() {
        return '⚠️ Сервис фактов сейчас недоступен, попробуй позже.'
    },
}
