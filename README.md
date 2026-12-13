# T4G News — Tools4GenZ News

**Stay Informed. Stay Ahead.**  
Production-ready, server-side rendered (SSR) digital news & media platform built for **Cloudflare Pages Functions, Cloudflare Workers, D1, KV, Cron Triggers**, and **Google Gemini API (`GEMINI_API_KEY`)**.

## Key Capabilities
- **Server-Side Rendered Edge Website (`apps/web`)**: Hono SSR on Cloudflare Pages Functions (`functions/[[route]].ts`) with a Workers Static Assets fallback (`wrangler.workers.toml`). Every public article, category, Hindi edition (`/hi`), ebook, and novel page returns complete indexable HTML directly from D1.
- **Independent Half-Hourly News Automation (`apps/news-worker`)**: Runs every 30 minutes (`*/30 * * * *`) on Cloudflare infrastructure with a 2-hour watchdog (`15 */2 * * *`), automatic 7-day storage retention cleanup, distributed D1 job locking, round-robin source diversity, ETag conditional fetching, SSRF URL filtering, duplicate detection, and editorial safety gates.
- **Google Gemini AI Engine (`packages/ai`)**: Uses `GEMINI_API_KEY` (default `gemini-3.1-flash-lite` with `gemini-3.5-flash-lite` fallback), strict JSON output validation, prompt-injection isolation, English-to-Hindi translation, and daily token budgeting.
- **SEO, GEO, AEO & Google News Readiness (`packages/seo`)**: Dynamic `/sitemap.xml`, 48-hour `/news-sitemap.xml`, `/rss.xml`, category & Hindi RSS feeds, JSON-LD (`NewsArticle`, `NewsMediaOrganization`, `WebSite`, `BreadcrumbList`, `FAQPage`), `hreflang`, `/robots.txt`, `/llms.txt`, and IndexNow.
- **Newsroom Admin Dashboard (`/admin`)**: Real-time D1 metrics, pending editorial review queue (Approve/Reject), article publisher, source toggle manager, manual ingestion trigger, and audit logging.

## Quick Start (Local & Deploy)
1. Install dependencies: `npm install`
2. Provision Cloudflare resources: `bash scripts/setup-cloudflare.sh`
3. Apply D1 migrations locally: `npm run db:migrate:local`
4. Add your `GEMINI_API_KEY` to `.dev.vars` (local) and `wrangler secret put GEMINI_API_KEY` (production).
5. Deploy to Cloudflare: `npm run deploy:all`

See `DEPLOYMENT.md` for full step-by-step Cloudflare + custom domain (`t4gnews.tools4genz.com`) + Search Console setup.
