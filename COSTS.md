# Cost & Free-Tier Quota Estimates

| Service | Cloudflare / Google Free Tier | T4G News Default Controls | When Paid Upgrade Needed |
|---|---|---|---|
| Cloudflare Pages + Functions | Unlimited static requests, 100k Worker req/day | KV + CDN edge caching (`max-age=120–180`) | >100k dynamic SSR req/day ($5/mo Workers Paid) |
| Cloudflare Workers (Cron) | 100k req/day, 10ms CPU/req (free) / 30s (paid) | `AI_MAX_ARTICLES_PER_HOUR=5` | Heavy batch processing ($5/mo Workers Paid) |
| Cloudflare D1 | 5 GB storage, 5M reads/day, 100k writes/day | Indexed queries + KV cache | >5M reads/day |
| Cloudflare R2 | Disabled for this deployment | Admin file uploads and hosted ebook downloads are disabled | Optional |
| Cloudflare KV | 100k reads/day, 1k writes/day | Selective cache invalidation on publish | High-write invalidation |
| Google Gemini API (`gemini-3.1-flash-lite`) | Free tier RPM/RPD limits via Google AI Studio | `AI_DAILY_TOKEN_BUDGET=250000`, `48` articles/day cap | High volume or SLA guarantees (Pay-as-you-go) |

**Initial Operating Cost:** $0/month within free tiers (domain renewal excluded).
