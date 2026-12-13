import type { Env } from '@t4g/shared';
import { runHalfHourlyNewsPipeline, runWatchdogCheck } from '@t4g/automation';

export default {
  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    if (controller.cron === '15 */2 * * *') {
      ctx.waitUntil(runWatchdogCheck(env));
    } else {
      ctx.waitUntil(runHalfHourlyNewsPipeline(env, 'cron'));
    }
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      const check = await runWatchdogCheck(env);
      return Response.json({ service: 't4g-news-automation-worker', ...check });
    }
    if (url.pathname === '/trigger' && request.method === 'POST') {
      const authHeader = request.headers.get('Authorization') || '';
      if (!env.SESSION_SECRET || authHeader !== `Bearer ${env.SESSION_SECRET}`) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
      }
      const summary = await runHalfHourlyNewsPipeline(env, 'manual');
      return Response.json(summary);
    }
    return Response.json({ service: 't4g-news-automation-worker', status: 'ok' });
  },
};
