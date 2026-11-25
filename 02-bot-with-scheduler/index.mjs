import {TELEGRAM_TOKEN} from '../token.mjs'

let offset = 0

setInterval(async () => {
    const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/getUpdates?offset=${offset}`)
    const {result} = await response.json()
    for (const update of result) {
        console.log(JSON.stringify(update.message, null, 2))
        // next request asks only for updates after this one; Telegram also drops the confirmed ones
        offset = update.update_id + 1

        const message = update.message
        if (!message?.text) continue
        await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                chat_id: message.chat.id,
                text: `Ха-ха, я за тобой повторяю: ${message.text}`,
            }),
        })
    }
}, 5000)
