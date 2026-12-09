import {telegramApiClient} from '../adapters/telegram-api-client.mjs'
import {dogCeoApiClient} from '../adapters/dog-ceo-api-client.mjs'
// Временное исключение application → presentation (только presenter'ы), см. AGENTS.md
import {getDogPhotoPresenter} from '../presentation/get-dog-photo-presenter.mjs'

// APPLICATION — сценарий «Фото собаки»: ссылка на фото → отправка картинкой.
// Что отправить — фото или текст ошибки — решает use case; тексты даёт getDogPhotoPresenter.

export const getDogPhotoUseCase = {
    async execute({chatId}) {
        let image
        try {
            image = await dogCeoApiClient.getRandomImage()
        } catch (error) {
            console.error('Dog CEO request failed:', error.message)
            await telegramApiClient.sendMessage(chatId, getDogPhotoPresenter.photoUnavailable())
            return
        }

        let sent
        try {
            sent = await telegramApiClient.sendPhoto(chatId, image.imageUrl)
        } catch (error) {
            sent = {ok: false, description: error.message}
        }
        if (!sent.ok) {
            console.error('sendPhoto failed:', sent.description)
            await telegramApiClient.sendMessage(chatId, getDogPhotoPresenter.photoNotSent())
        }
    },
}
