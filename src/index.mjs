import {serve} from '@hono/node-server';
import {httpApp} from './presentation/http-app.mjs'
import {telegramApiClient} from './adapters/telegram-api-client.mjs'
import {config} from "./config.mjs";

const PORT = Number(process.env.PORT) || 3000;
const webhookUrl = config.publicUrl + "/telegram/webhook";

serve({fetch: httpApp.fetch, port: PORT}, async (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);

    try {
        const result = await telegramApiClient.setWebhook(webhookUrl);
        if (!result.ok) {
            console.error(`setWebhook failed: ${result.description}`);
            return;
        }
        console.log(`Webhook set: ${webhookUrl}`);
    } catch (error) {
        console.error('setWebhook request error:', error);
    }
});
