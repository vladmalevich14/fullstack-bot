import {telegramApiClient} from '../adapters/telegram-api-client.mjs'
import {nagerDateApiClient} from '../adapters/nager-date-api-client.mjs'

// APPLICATION — /holidays <код страны>: ближайшие государственные праздники

const MAX_HOLIDAYS = 5
const COUNTRY_CODE_PATTERN = /^[a-z]{2}$/i
const DAY_MS = 24 * 60 * 60 * 1000

const USAGE = '🎉 Укажи двухбуквенный код страны (ISO 3166-1), например:\n/holidays BY\n/holidays DE\n/holidays US'

const formatDate = (isoDate) => isoDate.split('-').reverse().join('.')

const daysUntil = (isoDate) => {
    const today = new Date(new Date().toISOString().slice(0, 10))
    const days = Math.round((new Date(isoDate) - today) / DAY_MS)
    if (days <= 0) return 'сегодня'
    if (days === 1) return 'завтра'
    return `через ${days} дн.`
}

const formatHoliday = ({date, localName, name}) => {
    const title = localName && localName !== name ? `${localName} (${name})` : name
    return `📅 ${formatDate(date)} — ${title}, ${daysUntil(date)}`
}

const buildReply = async (args) => {
    if (!args) return USAGE
    if (!COUNTRY_CODE_PATTERN.test(args)) return `😕 «${args}» — не код страны.\n\n${USAGE}`
    const countryCode = args.toUpperCase()

    try {
        const countries = await nagerDateApiClient.getAvailableCountries()
        const country = countries.find((item) => item.countryCode === countryCode)
        if (!country) return `🔍 Страна с кодом ${countryCode} не найдена или не поддерживается.\n\n${USAGE}`

        const holidays = await nagerDateApiClient.getNextPublicHolidays(countryCode)
        if (holidays.length === 0) return `🤷 Для ${country.name} нет праздников в ближайший год.`

        return [
            `🎉 Ближайшие праздники: ${country.name}`,
            '',
            ...holidays.slice(0, MAX_HOLIDAYS).map(formatHoliday),
        ].join('\n')
    } catch (error) {
        console.error('getHolidaysUseCase:', error.message)
        return '⚠️ Сервис праздников сейчас недоступен. Попробуй чуть позже.'
    }
}

export const getHolidaysUseCase = {
    async execute({chatId, args}) {
        await telegramApiClient.sendMessage(chatId, await buildReply(args.trim()))
    },
}
