-- T4G News — 30-Minute Automation, 7-Day Auto-Retention & Diverse Working Feeds (Migration 0005)
PRAGMA foreign_keys = ON;

-- 1. Update automation settings for 30-minute runs and 7-day retention
INSERT OR REPLACE INTO system_settings (key, value, description) VALUES
  ('article_retention_days', '7', 'Automatically delete news articles and raw items older than this many days'),
  ('max_articles_per_run', '4', 'Maximum new English articles processed per 30-minute cron run'),
  ('max_articles_per_hour', '4', 'Legacy key kept synced with max_articles_per_run'),
  ('max_articles_per_day', '48', 'Daily ceiling on auto-published AI articles to stay within free quotas');

-- 2. Fix failing PIB feeds (pib.gov.in returns HTTP 403 to bots) using Google News site:pib.gov.in RSS
UPDATE news_sources
SET feed_url = 'https://news.google.com/rss/search?q=site:pib.gov.in&hl=en-IN&gl=IN&ceid=IN:en',
    failure_count = 0,
    rate_limit_minutes = 30,
    license_notes = 'Official Press Information Bureau (PIB) India releases indexed via Google News RSS; cite PIB and original link.',
    updated_at = datetime('now')
WHERE id = 'src-pib-en';

UPDATE news_sources
SET feed_url = 'https://news.google.com/rss/search?q=site:pib.gov.in&hl=hi&gl=IN&ceid=IN:hi',
    failure_count = 0,
    rate_limit_minutes = 30,
    license_notes = 'Official PIB India Hindi press releases indexed via Google News RSS; cite PIB India.',
    updated_at = datetime('now')
WHERE id = 'src-pib-hi';

-- 3. Allow verified official RBI press releases to auto-publish unless flagged by sensitive-topic gate
UPDATE news_sources
SET requires_manual_review = 0,
    rate_limit_minutes = 60,
    updated_at = datetime('now')
WHERE id = 'src-rbi-en';

-- 4. Switch NASA feed to official News Releases feed & throttle polling
UPDATE news_sources
SET feed_url = 'https://www.nasa.gov/news-release/feed/',
    rate_limit_minutes = 120,
    updated_at = datetime('now')
WHERE id = 'src-nasa-en';

-- 5. Add diverse verified India, Economy, Startups, Tech, Sports & Gujarat news feeds
INSERT OR IGNORE INTO news_sources (
  id, name, source_url, feed_url, source_type, language, region,
  default_category_slug, reliability_tier, license_notes, attribution_required,
  rate_limit_minutes, requires_manual_review, is_active
) VALUES
  ('src-india-econ', 'India Economy, RBI & Digital Payments Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=India+economy+OR+RBI+OR+UPI+when:2d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'economy', 'high', 'Curated Indian economy and policy updates; summarize independently and cite primary source.', 1, 30, 0, 1),
  ('src-india-tech', 'India Startups, AI & ISRO Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=India+startup+OR+AI+OR+ISRO+when:2d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'startups', 'high', 'Indian technology, startup, and ISRO news; summarize independently with primary attribution.', 1, 30, 0, 1),
  ('src-india-sports', 'India Cricket & Sports Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=India+cricket+OR+sports+when:2d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'sports', 'high', 'Indian sports and cricket updates; summarize facts independently with source attribution.', 1, 30, 0, 1),
  ('src-gujarat-wire', 'Gujarat & Regional Progress Wire', 'https://news.google.com', 'https://news.google.com/rss/search?q=Gujarat+OR+Ahmedabad+OR+Surat+when:3d&hl=en-IN&gl=IN&ceid=IN:en', 'rss', 'en', 'IN', 'gujarat', 'high', 'Gujarat regional infrastructure, industry, and civic updates with source attribution.', 1, 60, 0, 1),
  ('src-huggingface-ai', 'Hugging Face AI Engineering Blog', 'https://huggingface.co/blog', 'https://huggingface.co/blog/feed.xml', 'rss', 'en', 'GLOBAL', 'artificial-intelligence', 'high', 'Open-source AI research and engineering announcements; summarize independently with attribution.', 1, 120, 0, 1),
  ('src-github-tech', 'GitHub Engineering & Developer Blog', 'https://github.blog', 'https://github.blog/feed/', 'rss', 'en', 'GLOBAL', 'technology', 'high', 'Developer ecosystem and software engineering announcements; summarize with attribution.', 1, 120, 0, 1);
