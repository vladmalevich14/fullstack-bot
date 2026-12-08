// Values come from environment variables (locally from .env, see .env.example).
export const config = {
    telegramToken: process.env.TELEGRAM_TOKEN,
    webhookSecret: process.env.WEBHOOK_SECRET,
    // Free key after registration: https://www.weatherapi.com/my/
    weatherApiKey: process.env.WEATHER_API_KEY,
    publicUrl: process.env.PUBLIC_URL,
};

const missing = Object.entries(config)
    .filter(([, value]) => !value?.trim())
    .map(([key]) => key);
if (missing.length > 0) {
    throw new Error(`Missing config values (check environment variables, see .env.example): ${missing.join(", ")}`);
}
