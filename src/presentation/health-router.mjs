import {Hono} from 'hono';

// PRESENTATION — проверка живости сервиса: GET /health → 200 {"status":"ok"}.
// Без секретов и без обращений к внешним сервисам: отвечает, пока процесс запущен.
// Его же использует Render (healthCheckPath в render.yaml).

export const healthRouter = new Hono();

healthRouter.get('/', (c) => c.json({status: 'ok'}));
