 // Конфигурация приложения — единственное место, где читаются переменные окружения.
// Локально значения приходят из .env / .env.local (шаблон — .env.example),
// на Render — из Environment / Secret Files сервиса. В репозитории секретов нет.

const required = {
    // Токен бота от @BotFather
    telegramToken: process.env.TELEGRAM_TOKEN,
    // Случайная строка: передаётся в setWebhook и проверяется в каждом входящем апдейте
    webhookSecret: process.env.WEBHOOK_SECRET,
    // Бесплатный ключ после регистрации: https://www.weatherapi.com/my/
    weatherApiKey: process.env.WEATHER_API_KEY,
    // Публичный HTTPS-адрес сервера без слэша в конце (ngrok локально, onrender.com в продакшне)
    publicUrl: process.env.PUBLIC_URL?.replace(/\/+$/, ''),
};

// Падаем на старте, а не на первом запросе: без этих значений бот бесполезен
const missing = Object.entries(required)
    .filter(([, value]) => !value?.trim())
    .map(([key]) => key);
if (missing.length > 0) {
    throw new Error(`Missing config values (check environment variables, see .env.example): ${missing.join(", ")}`);
}

export const config = {
    ...required,
    // Необязательная: Render задаёт PORT сам, локально — 3000
    port: Number(process.env.PORT) || 3000,
};
