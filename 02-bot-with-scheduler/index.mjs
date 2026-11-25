import {TELEGRAM_TOKEN} from '../token.mjs'

let offset = 0

setInterval(async () => {
    const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/getUpdates?offset=${offset}`)
    const {result} = await response.json()
    for (const update of result) {
        console.log(JSON.stringify(update.message, null, 2))
        // next request asks only for updates after this one; Telegram also drops the confirmed ones
        offset = update.update_id + 1
    }
}, 5000)
