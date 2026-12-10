-- T4G News — India Progress Category, Real-Time Macro Indicators & Multi-Region Sources (Migration 0004)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS macro_indicators (
  indicator_key TEXT PRIMARY KEY,
  country_code TEXT NOT NULL DEFAULT 'IND',
  label_en TEXT NOT NULL,
  label_hi TEXT NOT NULL,
  value_text TEXT NOT NULL,
  data_year TEXT NOT NULL,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Add dedicated "India Rising & Innovation" category for positive national developments
INSERT OR IGNORE INTO categories (slug, name_en, name_hi, description_en, description_hi, display_order, is_featured) VALUES
  ('india-progress', 'India Rising & Innovation', 'बढ़ता भारत और नवाचार',
   'Verified positive developments in Indian infrastructure, digital public goods, clean energy, space, manufacturing, and innovation.',
   'भारत के बुनियादी ढांचे, डिजिटल पब्लिक इंफ्रास्ट्रक्चर, स्वच्छ ऊर्जा, अंतरिक्ष और नवाचार की सत्यापित सकारात्मक खबरें।',
   2, 1),
  ('geopolitics', 'Geopolitics', 'भू-राजनीति',
   'Global diplomacy, international treaties, strategic shifts, and major world events.',
   'वैश्विक कूटनीति, अंतरराष्ट्रीय संबंध और प्रमुख वैश्विक घटनाएं।',
   3, 1);

-- Expanded Multi-Region Permitted Official & Public-Interest News Sources
INSERT OR IGNORE INTO news_sources (
  id, name, source_url, feed_url, source_type, language, region,
  default_category_slug, reliability_tier, license_notes, attribution_required,
  rate_limit_minutes, requires_manual_review, is_active
) VALUES
  ('src-un-news', 'United Nations News (Global Affairs)', 'https://news.un.org', 'https://news.un.org/feed/subscribe/en/news/all/rss.xml', 'rss', 'en', 'GLOBAL', 'geopolitics', 'official', 'Official United Nations public news feed; attribute UN News and link to original report.', 1, 60, 0, 1),
  ('src-who-news', 'World Health Organization (WHO) News', 'https://www.who.int', 'https://www.who.int/rss-feeds/news-english.xml', 'rss', 'en', 'GLOBAL', 'health', 'official', 'Official WHO public health advisories and releases; cite WHO directly.', 1, 120, 0, 1),
  ('src-esa-space', 'European Space Agency (ESA) Top News', 'https://www.esa.int', 'https://www.esa.int/rssfeed/TopNews', 'rss', 'en', 'GLOBAL', 'space', 'official', 'Official ESA public releases; summarize independently with clear attribution.', 1, 120, 0, 1),
  ('src-worldbank-news', 'World Bank Global Economy News', 'https://www.worldbank.org', 'https://www.worldbank.org/en/news/all?format=rss', 'rss', 'en', 'GLOBAL', 'economy', 'official', 'Official World Bank global & India economic reports; cite World Bank and original link.', 1, 180, 0, 1),
  ('src-pib-hi', 'Press Information Bureau (PIB) Hindi', 'https://pib.gov.in', 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=2&Regid=3', 'rss', 'hi', 'IN', 'india-progress', 'official', 'Official Government of India Hindi press releases; cite PIB India.', 1, 60, 0, 1),
  ('src-mit-tech', 'MIT News — AI & Computing', 'https://news.mit.edu', 'https://news.mit.edu/topic/mitartificial-intelligence2-rss.xml', 'rss', 'en', 'GLOBAL', 'artificial-intelligence', 'high', 'Public university research news feed; summarize independently with attribution link.', 1, 180, 0, 1);
