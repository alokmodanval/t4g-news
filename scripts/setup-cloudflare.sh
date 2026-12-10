#!/usr/bin/env bash
set -euo pipefail

echo "=== T4G News — Cloudflare Resource Provisioning ==="
echo "1. Creating D1 database..."
npx wrangler d1 create t4g-news-db

echo "2. Creating KV namespace..."
npx wrangler kv namespace create CACHE

echo "3. Creating R2 bucket..."
npx wrangler r2 bucket create t4g-news-media

echo ""
echo "Next steps:"
echo "  1. Copy the D1 database_id and KV namespace id into:"
echo "     - apps/web/wrangler.toml"
echo "     - apps/web/wrangler.workers.toml"
echo "     - apps/news-worker/wrangler.toml"
echo "  2. Run D1 migrations:"
echo "     npx wrangler d1 migrations apply t4g-news-db --remote --config apps/web/wrangler.toml"
echo "  3. Set secrets (NEVER commit these to GitHub):"
echo "     cd apps/news-worker && npx wrangler secret put GEMINI_API_KEY && npx wrangler secret put SESSION_SECRET"
echo "     cd ../web && npx wrangler pages secret put GEMINI_API_KEY --project-name t4g-news"
echo "     npx wrangler pages secret put SESSION_SECRET --project-name t4g-news"
echo "  4. Deploy:"
echo "     npm run deploy:all"
