import {serve} from '@hono/node-server';
import {httpApp} from './presentation/http-app.mjs'
import {telegramCommandRouter} from './presentation/telegram-command-router.mjs'
import {telegramApiClient} from './adapters/telegram-api-client.mjs'

const PORT = Number(process.env.PORT) || 3000;
const WEBHOOK_URL = process.env.WEBHOOK_URL ?? 'https://reforest-case-reprocess.ngrok-free.dev/telegram/webhook';

serve({fetch: httpApp.fetch, port: PORT}, async (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);

    try {
        const result = await telegramApiClient.setWebhook(WEBHOOK_URL);
        if (!result.ok) {
            console.error(`setWebhook failed: ${result.description}`);
            return;
        }
        console.log(`Webhook set: ${WEBHOOK_URL}`);

        const commandsResult = await telegramApiClient.setMyCommands(telegramCommandRouter.commands);
        if (!commandsResult.ok) console.error(`setMyCommands failed: ${commandsResult.description}`);
    } catch (error) {
        console.error('Telegram setup request error:', error.message);
    }
});
