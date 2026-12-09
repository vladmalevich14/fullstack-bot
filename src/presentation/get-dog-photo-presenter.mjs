// PRESENTATION — presenter сценария «Фото собаки» (/dog): исход → текст сообщения.
// Само фото — не строка: его отправляет use case через sendPhoto (см. AGENTS.md).
// Здесь только тексты ошибок. Чистые функции: без импортов и бизнес-правил.

export const getDogPhotoPresenter = {
    photoUnavailable() {
        return '⚠️ Сервис с фото собак сейчас недоступен, попробуй позже.'
    },

    photoNotSent() {
        return '⚠️ Не получилось отправить фото, попробуй ещё раз.'
    },
}
