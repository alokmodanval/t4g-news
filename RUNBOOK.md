# Operations Runbook

- **Check Web Health:** `GET https://t4gnews.tools4genz.com/api/health`
- **Check Automation Watchdog:** `GET https://<worker-subdomain>/health`
- **Pause Automation:** Set `automation_enabled = 'false'` in `system_settings` via D1 or Admin Dashboard.
- **Rollback Web Deployment:** Cloudflare Dashboard → Pages → `t4g-news` → Deployments → Rollback to previous deployment.
- **Rollback Worker:** `npx wrangler rollback` inside `apps/news-worker`.
