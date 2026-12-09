// PRESENTATION — presenter ответа по умолчанию: список команд.
// /start в список сознательно не входит (FR-4.1): пользователь уже общается с ботом.

export const getCommandListPresenter = {
    commandList() {
        return [
            'Рад буду помочь, выбери команду:',
            '/convert <сумма> <из валюты> <в валюту> — конвертация, например /convert 100 USD EUR',
            '/weather <город> — погода сейчас, например /weather Минск',
            '/joke [категория] — шутка, например /joke programming',
            '/dog — случайное фото собаки',
            '/fact — случайный любопытный факт',
        ].join('\n')
    },
}
