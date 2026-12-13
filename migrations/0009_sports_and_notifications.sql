-- T4G News — Dedicated Indian Sports Feeds & Push/Alert Subscriptions (Migration 0009)
PRAGMA foreign_keys = ON;

-- 1. Enrich notifications table for bilingual broadcast news alerts
ALTER TABLE notifications ADD COLUMN language TEXT NOT NULL DEFAULT 'en';
ALTER TABLE notifications ADD COLUMN category_slug TEXT NOT NULL DEFAULT '';
ALTER TABLE notifications ADD COLUMN is_breaking INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_notifications_lang_created ON notifications(language, created_at DESC);

-- 2. Browser Push / Alert Subscriptions registry
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id TEXT PRIMARY KEY,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL DEFAULT '',
  auth TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'en',
  topics_json TEXT NOT NULL DEFAULT '["breaking","india","sports","parliament","artificial-intelligence"]',
  user_agent TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_push_subs_active ON push_subscriptions(is_active, language);

-- 3. Dedicated Indian & Global Sports RSS Feeds
INSERT OR IGNORE INTO news_sources (
  id, name, source_url, feed_url, source_type, language, region,
  default_category_slug, reliability_tier, license_notes, attribution_required,
  rate_limit_minutes, requires_manual_review, is_active
) VALUES
  ('src-sports-hindu', 'The Hindu — All India Sport', 'https://www.thehindu.com/sport/', 'https://www.thehindu.com/sport/feeder/default.rss', 'rss', 'en', 'IN', 'sports', 'high', 'Indian multi-sport reporting; summarize independently with attribution link.', 1, 30, 0, 1),
  ('src-sports-cricket-hindu', 'The Hindu — Indian Cricket', 'https://www.thehindu.com/sport/cricket/', 'https://www.thehindu.com/sport/cricket/feeder/default.rss', 'rss', 'en', 'IN', 'sports', 'high', 'Indian & international cricket news; summarize with attribution.', 1, 30, 0, 1),
  ('src-sports-football-hindu', 'The Hindu — Football & ISL', 'https://www.thehindu.com/sport/football/', 'https://www.thehindu.com/sport/football/feeder/default.rss', 'rss', 'en', 'IN', 'sports', 'high', 'Indian & global football coverage; summarize with attribution.', 1, 45, 0, 1),
  ('src-sports-espncricinfo', 'ESPNcricinfo — India Cricket Wire', 'https://www.espncricinfo.com', 'https://www.espncricinfo.com/rss/content/story/feeds/6.xml', 'rss', 'en', 'IN', 'sports', 'high', 'Cricket match reports and updates; summarize independently with source attribution.', 1, 30, 0, 1),
  ('src-sports-olympics-bing', 'India Olympics, Badminton, Chess & Athletics Wire', 'https://www.bing.com/news', 'https://www.bing.com/news/search?q=India+Olympics+athletics+Neeraj+Chopra+badminton+chess&format=rss&mkt=en-in', 'rss', 'en', 'IN', 'sports', 'high', 'Indian athletics, Olympics, badminton, and chess updates with attribution.', 1, 45, 0, 1);
