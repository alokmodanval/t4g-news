# Deployment Guide — Cloudflare & `t4gnews.tools4genz.com`

## 1. Push Code to GitHub
```bash
git init
git add .
git commit -m "Initial T4G News Cloudflare + Gemini platform"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/t4g-news.git
git push -u origin main
```

## 2. Provision Cloudflare D1, KV, and R2
```bash
npx wrangler login
npx wrangler d1 create t4g-news-db
npx wrangler kv namespace create CACHE
npx wrangler r2 bucket create t4g-news-media
```
Paste the returned `database_id` and KV `id` into:
- `apps/web/wrangler.toml`
- `apps/web/wrangler.workers.toml`
- `apps/news-worker/wrangler.toml`

## 3. Apply D1 Database Migrations
```bash
npx wrangler d1 migrations apply t4g-news-db --remote --config apps/web/wrangler.toml
```

## 4. Configure Production Secrets (Gemini API)
```bash
# For Hourly Automation Worker
cd apps/news-worker
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put SESSION_SECRET

# For Pages SSR Website
cd ../web
npx wrangler pages project create t4g-news --production-branch main
npx wrangler pages secret put GEMINI_API_KEY --project-name t4g-news
npx wrangler pages secret put SESSION_SECRET --project-name t4g-news
npx wrangler pages secret put ADMIN_BOOTSTRAP_EMAIL --project-name t4g-news
```

## 5. Deploy Both Services
```bash
npm run deploy:worker
npm run deploy:web
```

## 6. Connect Custom Domain (`t4gnews.tools4genz.com`)
1. Open Cloudflare Dashboard → **Workers & Pages** → `t4g-news` → **Custom domains**.
2. Add `t4gnews.tools4genz.com`. Cloudflare automatically creates the isolated CNAME DNS record without modifying your root `tools4genz.com` site.
3. Verify HTTPS is Active (Full Strict).

## 7. Bootstrap Your First Admin Account
Send a `POST` request to `https://t4gnews.tools4genz.com/api/auth/register` using a secure API client with the header `Authorization: Bearer <SESSION_SECRET>`, the email matching `ADMIN_BOOTSTRAP_EMAIL` and a strong password (min 10 characters), then sign in at `https://t4gnews.tools4genz.com/admin`.

## 8. Google Search Console Setup
1. Add `https://t4gnews.tools4genz.com` as a property in Google Search Console (DNS TXT or `GSC_SITE_VERIFICATION` env var).
2. Submit `https://t4gnews.tools4genz.com/sitemap.xml` and `https://t4gnews.tools4genz.com/news-sitemap.xml`.
3. Never use Google's restricted Indexing API for ordinary news articles; rely on XML sitemaps + RSS + clean SSR HTML.
