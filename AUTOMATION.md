# Hourly News Automation & Reliability

- **Primary Cron Trigger:** `0 * * * *` (runs top of every hour on Cloudflare Workers).
- **Watchdog Cron Trigger:** `30 */2 * * *` (checks if >2 hours elapsed without a successful run; posts alert to `ALERT_WEBHOOK_URL` if configured).
- **Pipeline Steps:** Distributed D1 lock → Fetch permitted RSS/Atom feeds with ETag + SSRF guard → Normalize & deduplicate → Process via Google Gemini API (`gemini-3.1-flash-lite` with `gemini-3.5-flash-lite` fallback) → Validate JSON schema → Run sensitive-topic editorial safety gate → Publish eligible articles (or route sensitive items to `pending_review`) → Optional Hindi translation → Invalidate KV cache → Ping IndexNow → Release lock.
- **Graceful Degradation:** If `GEMINI_API_KEY` is unavailable or daily token budget (`250,000` tokens/day default) is reached, discovered items remain safely queued in `raw_news_items` (`status = 'validated'`) and resume automatically once budget/service recovers.
