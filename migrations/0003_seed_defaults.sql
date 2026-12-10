-- T4G News — Default Structural Configuration (Migration 0003)
-- Note: Contains ONLY structural categories, RBAC roles, official public news source registry,
-- and platform settings. Zero fabricated articles, authors, or metrics.

-- Roles
INSERT OR IGNORE INTO roles (id, name, description) VALUES
  (1, 'admin', 'Full platform, automation, user, and infrastructure administration'),
  (2, 'editor', 'Approve, reject, schedule, edit, and correct articles and library content'),
  (3, 'author', 'Create and edit draft articles, ebooks, and novel chapters'),
  (4, 'reviewer', 'Review pending AI-assisted and sensitive articles'),
  (5, 'reader', 'Registered reader with bookmarks, history, and preferences');

-- Permissions
INSERT OR IGNORE INTO permissions (code, description) VALUES
  ('articles:create', 'Create draft articles'),
  ('articles:edit', 'Edit articles'),
  ('articles:publish', 'Approve and publish articles'),
  ('articles:correct', 'Issue public corrections'),
  ('articles:archive', 'Archive or unpublish articles'),
  ('categories:manage', 'Manage categories and tags'),
  ('sources:manage', 'Add, edit, toggle, and test news sources'),
  ('automation:manage', 'Configure and trigger hourly news automation'),
  ('library:manage', 'Manage ebooks and novels'),
  ('users:manage', 'Manage users and roles'),
  ('audit:view', 'View audit logs and system health');

-- Role -> Permission mappings
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
  SELECT 1, id FROM permissions;

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
  SELECT 2, id FROM permissions WHERE code IN (
    'articles:create', 'articles:edit', 'articles:publish', 'articles:correct',
    'articles:archive', 'categories:manage', 'library:manage', 'audit:view'
  );

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
  SELECT 3, id FROM permissions WHERE code IN ('articles:create', 'articles:edit', 'library:manage');

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
  SELECT 4, id FROM permissions WHERE code IN ('articles:publish', 'articles:correct', 'audit:view');

-- Default Editorial Desk Author (Transparently marked as AI-assisted desk)
INSERT OR IGNORE INTO authors (id, slug, name, role_title, bio, is_ai_assisted_desk) VALUES
  ('t4g-editorial-desk', 't4g-news-desk', 'T4G News Editorial Desk', 'AI-Assisted Newsroom Desk',
   'Verified primary-source summaries and explainers compiled by the T4G News Editorial Desk using transparent AI-assisted workflows under human editorial oversight.', 1);

-- 25 Database-Driven Categories (English + Hindi)
INSERT OR IGNORE INTO categories (slug, name_en, name_hi, description_en, description_hi, display_order, is_featured) VALUES
  ('india', 'India', 'भारत', 'National news, public policy, and developments across India.', 'भारत की प्रमुख खबरें, नीतियां और राष्ट्रीय अपडेट।', 1, 1),
  ('world', 'World', 'दुनिया', 'Global affairs, diplomacy, and international developments.', 'अंतरराष्ट्रीय खबरें और वैश्विक घटनाक्रम।', 2, 1),
  ('technology', 'Technology', 'टेक्नोलॉजी', 'Consumer tech, software, cybersecurity, and digital innovation.', 'टेक्नोलॉजी, सॉफ्टवेयर, गैजेट्स और डिजिटल नवाचार।', 3, 1),
  ('artificial-intelligence', 'Artificial Intelligence', 'आर्टिफिशियल इंटेलिजेंस', 'AI models, research breakthroughs, tools, and AI policy.', 'एआई मॉडल, रिसर्च, टूल्स और नीतियां।', 4, 1),
  ('business', 'Business', 'बिजनेस', 'Corporate news, markets, and industry shifts.', 'व्यापार, कंपनियां और बाजार की खबरें।', 5, 1),
  ('finance', 'Finance', 'फाइनेंस', 'Personal finance, banking, RBI updates, and investments.', 'पर्सनल फाइनेंस, बैंकिंग और आरबीआई अपडेट।', 6, 0),
  ('economy', 'Economy', 'अर्थव्यवस्था', 'Macroeconomics, GDP, inflation, and fiscal policy.', 'भारतीय और वैश्विक अर्थव्यवस्था के प्रमुख अपडेट।', 7, 0),
  ('startups', 'Startups', 'स्टार्टअप्स', 'Indian and global startups, funding, and founders.', 'स्टार्टअप इकोसिस्टम, फंडिंग और इनोवेशन।', 8, 1),
  ('politics', 'Politics', 'राजनीति', 'Parliament, governance, and verified political reporting.', 'संसद, शासन और सत्यापित राजनीतिक समाचार।', 9, 0),
  ('education', 'Education', 'शिक्षा', 'Universities, exams, NEP updates, and academic news.', 'शिक्षा, परीक्षाएं, विश्वविद्यालय और नीतियां।', 10, 1),
  ('career-and-jobs', 'Career & Jobs', 'करियर और नौकरियां', 'Hiring trends, skills, government exams, and career guidance.', 'नौकरियां, करियर टिप्स और भर्ती अपडेट।', 11, 1),
  ('student-news', 'Student News', 'छात्र समाचार', 'Scholarships, results, admissions, and campus updates.', 'छात्रवृत्ति, परीक्षा परिणाम और एडमिशन अपडेट।', 12, 0),
  ('government-schemes', 'Government Schemes', 'सरकारी योजनाएं', 'Official central and state public welfare schemes.', 'केंद्र और राज्य सरकार की आधिकारिक योजनाएं।', 13, 0),
  ('science', 'Science', 'विज्ञान', 'Scientific research, physics, climate, and discoveries.', 'वैज्ञानिक शोध, खोजें और नवाचार।', 14, 0),
  ('space', 'Space', 'अंतरिक्ष', 'ISRO, NASA, satellites, and space exploration.', 'इसरो, नासा और अंतरिक्ष मिशन अपडेट।', 15, 1),
  ('environment', 'Environment', 'पर्यावरण', 'Climate action, sustainability, and conservation.', 'पर्यावरण, जलवायु परिवर्तन और संरक्षण।', 16, 0),
  ('health', 'Health', 'स्वास्थ्य', 'Public health advisories, medical research, and wellness.', 'स्वास्थ्य सलाह, चिकित्सा शोध और वेलनेस।', 17, 0),
  ('sports', 'Sports', 'खेल', 'Cricket, athletics, tournaments, and official sports updates.', 'क्रिकेट, ओलंपिक और अन्य खेल समाचार।', 18, 1),
  ('entertainment', 'Entertainment', 'मनोरंजन', 'Cinema, streaming, music, and cultural releases.', 'सिनेमा, ओटीटी, संगीत और कला।', 19, 0),
  ('gaming', 'Gaming', 'गेमिंग', 'Esports, game releases, hardware, and gaming culture.', 'गेमिंग, ई-स्पोर्ट्स और नए गेम लॉन्च।', 20, 0),
  ('lifestyle', 'Lifestyle', 'लाइफस्टाइल', 'Culture, productivity, travel, and modern living.', 'लाइफस्टाइल, यात्रा और आधुनिक जीवनशैली।', 21, 0),
  ('automobile', 'Automobile', 'ऑटोमोबाइल', 'EVs, cars, bikes, and mobility infrastructure.', 'इलेक्ट्रिक वाहन, कार, बाइक और मोबिलिटी।', 22, 0),
  ('social-media', 'Social Media', 'सोशल मीडिया', 'Platform updates, creator economy, and digital policies.', 'सोशल मीडिया प्लेटफॉर्म अपडेट और क्रिएटर इकोनॉमी।', 23, 0),
  ('internet-trends', 'Internet Trends', 'इंटरनेट ट्रेंड्स', 'Verified digital culture and web trends.', 'डिजिटल संस्कृति और प्रमुख इंटरनेट ट्रेंड्स।', 24, 0),
  ('gujarat', 'Gujarat & Regional', 'गुजरात और क्षेत्रीय', 'Gujarat state news, infrastructure, education, and regional updates.', 'गुजरात और क्षेत्रीय समाचार, विकास और अपडेट।', 25, 1);

-- Permitted Official & Public-Interest News Sources Registry
-- Administrators should review and toggle active status in Admin Dashboard before production use.
INSERT OR IGNORE INTO news_sources (
  id, name, source_url, feed_url, source_type, language, region,
  default_category_slug, reliability_tier, license_notes, attribution_required,
  rate_limit_minutes, requires_manual_review, is_active
) VALUES
  ('src-pib-en', 'Press Information Bureau (PIB) India', 'https://pib.gov.in', 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3', 'rss', 'en', 'IN', 'india', 'official', 'Official Government of India press releases; cite PIB and original release URL.', 1, 60, 0, 1),
  ('src-rbi-en', 'Reserve Bank of India (RBI) Press Releases', 'https://www.rbi.org.in', 'https://www.rbi.org.in/pressreleases_rss.xml', 'rss', 'en', 'IN', 'finance', 'official', 'Official RBI public press releases; cite RBI and link directly to primary release.', 1, 120, 1, 1),
  ('src-nasa-en', 'NASA Breaking News', 'https://www.nasa.gov', 'https://www.nasa.gov/rss/dyn/breaking_news.rss', 'rss', 'en', 'GLOBAL', 'space', 'official', 'US Federal public domain releases; attribute NASA and link to original announcement.', 1, 120, 0, 1),
  ('src-google-ai', 'Google AI & Research Blog', 'https://blog.google/technology/ai/', 'https://blog.google/technology/ai/rss/', 'rss', 'en', 'GLOBAL', 'artificial-intelligence', 'high', 'Official company blog feed; summarize independently with clear attribution, do not republish full text.', 1, 120, 0, 1),
  ('src-cloudflare-blog', 'Cloudflare Blog', 'https://blog.cloudflare.com', 'https://blog.cloudflare.com/rss/', 'rss', 'en', 'GLOBAL', 'technology', 'high', 'Official engineering blog; summarize independently with attribution link.', 1, 180, 0, 1);

-- Default System Settings
INSERT OR IGNORE INTO system_settings (key, value, description) VALUES
  ('automation_enabled', 'true', 'Master toggle for hourly Cloudflare Cron news automation'),
  ('ai_provider', 'gemini', 'Primary AI provider (gemini)'),
  ('ai_model', 'gemini-3.1-flash-lite', 'Primary Google Gemini model for structured news processing'),
  ('ai_fallback_model', 'gemini-3.5-flash-lite', 'Fallback Gemini model on rate-limit or transient errors'),
  ('max_articles_per_hour', '5', 'Maximum auto-published articles per hourly cron invocation'),
  ('max_articles_per_day', '48', 'Daily ceiling on auto-published articles to stay within free quotas'),
  ('daily_token_budget', '250000', 'Maximum Gemini API tokens allowed per UTC day'),
  ('auto_translate_hindi', 'true', 'Generate Hindi translation for high-priority verified English articles'),
  ('min_quality_score', '0.75', 'Minimum editorial quality score required for auto-publication'),
  ('monetization_adsense_enabled', 'false', 'Enable Google AdSense slots (requires publisher approval)'),
  ('monetization_adsense_client', '', 'Google AdSense Publisher ID (ca-pub-...)');

-- Default Feature Flags
INSERT OR IGNORE INTO feature_flags (key, enabled, description) VALUES
  ('pwa_installable', 1, 'Enable Progressive Web App manifest and service worker'),
  ('hindi_edition', 1, 'Enable /hi Hindi edition routes and hreflang tags'),
  ('ebooks_library', 1, 'Enable Ebooks digital reading library'),
  ('novels_library', 1, 'Enable serialized Novels reader'),
  ('user_accounts', 1, 'Enable optional user accounts, bookmarks, and reading history'),
  ('indexnow_ping', 0, 'Ping IndexNow on new publication when INDEXNOW_KEY is configured'),
  ('llms_txt', 1, 'Serve /llms.txt machine-readable site guide');
