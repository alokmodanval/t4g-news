# Half-Hourly News Automation, Retention & Reliability

- **Primary Cron Trigger:** `*/30 * * * *` (runs every 30 minutes on Cloudflare Workers).
- **Watchdog Cron Trigger:** `15 */2 * * *` (checks if >90 minutes elapsed without a successful run; posts alert to `ALERT_WEBHOOK_URL` if configured).
- **Automatic 7-Day Storage Retention:** Each run automatically prunes news articles, `raw_news_items`, `news_clusters`, orphaned tags/bookmarks, expired sessions, and stale logs older than `article_retention_days` (default `7` days) via `pruneOldNewsData()`.
- **Source Diversity & Filtering:** Enforces per-source `rate_limit_minutes`, filters non-news evergreen learning pages, and uses round-robin selection across active sources (`selectDiverseQueueItems`) so all categories stay balanced.
- **Pipeline Steps:** Distributed D1 lock → 7-day retention cleanup → Sync World Bank India Macro Pulse → Fetch permitted RSS/Atom feeds with ETag + SSRF guard → Normalize & deduplicate → Round-robin process via Google Gemini API (+ Groq failover) → Validate JSON schema → Run sensitive-topic editorial safety gate → Auto-flag fresh Breaking/Editor's Pick stories → Optional Hindi translation → Invalidate KV cache → Ping IndexNow → Release lock.
- **Graceful Degradation:** If `GEMINI_API_KEY` is unavailable or daily token budget (`250,000` tokens/day default) is reached, discovered items remain safely queued in `raw_news_items` (`status = 'validated'`) and resume automatically once budget/service recovers.
