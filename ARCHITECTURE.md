# T4G News — System Architecture

## Monorepo Layout
- `apps/web`: Hono SSR web application + REST API deployed via Cloudflare Pages Functions (`functions/[[route]].ts`) or Workers Static Assets (`wrangler.workers.toml`).
- `apps/news-worker`: Standalone Cloudflare Cron Worker (`*/30 * * * *` half-hourly pipeline + 7-day auto-retention + `15 */2 * * *` watchdog).
- `packages/ai`: Provider-independent AI abstraction with `GeminiProvider` (`GEMINI_API_KEY`) as primary provider.
- `packages/database`: Cloudflare D1 query helpers, FTS5 full-text search, distributed locks, audit logging.
- `packages/news-ingestion`: RSS 2.0 / Atom / JSON Feed parser with SSRF protection, ETag conditional fetching, and similarity deduplication.
- `packages/editorial`: Publishing workflow state machine, sensitive-topic manual-review router, time-decayed trending engine.
- `packages/seo`: JSON-LD structured data, dynamic XML sitemaps, 48-hour Google News sitemap, RSS 2.0 feeds, `robots.txt`, `/llms.txt`, IndexNow.
- `packages/security`: OWASP headers, CSP, HSTS, Web Crypto PBKDF2 hashing, RBAC, Turnstile verification, rate limiting, HTML sanitization.
- `packages/ui`: Mobile-first editorial CSS design system (navy/white/crimson, dark mode, WCAG 2.2 AA) and SSR HTML templates.
- `migrations/`: Version-controlled D1 SQL migrations (`0001_initial_schema.sql`, `0002_fts5_search.sql`, `0003_seed_defaults.sql`).
