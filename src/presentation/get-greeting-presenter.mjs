// PRESENTATION — presenter сценария «Приветствие» (/start): исход → текст сообщения.
// Чистые функции: без импортов и бизнес-правил (см. AGENTS.md).

export const getGreetingPresenter = {
    // firstName может отсутствовать в профиле Telegram — тогда приветствие без имени
    greeting(firstName) {
        const greeting = firstName ? `👋 Привет, ${firstName}!` : '👋 Привет!'
        return [
            `${greeting} Я умею конвертировать валюты, показывать погоду, шутить, присылать фото собак и рассказывать факты.`,
            'Попробуй, например:',
            '/convert 100 USD EUR',
            '/weather Минск',
            '/joke programming',
            '/dog',
            '/fact',
        ].join('\n')
    },
}
