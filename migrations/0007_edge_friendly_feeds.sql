-- T4G News — Edge-Friendly Bing News & Direct Indian/Global RSS Feeds (Migration 0007)
-- Replaces news.google.com RSS endpoints (which block Cloudflare Worker IPs) with
-- Bing News RSS + direct publisher RSS feeds (Times of India, Indian Express, The Hindu, Livemint, IGN, BBC Hindi).
PRAGMA foreign_keys = ON;

UPDATE news_sources
SET feed_url = 'https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms',
    source_url = 'https://timesofindia.indiatimes.com',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-pib-en';

UPDATE news_sources
SET feed_url = 'https://feeds.bbci.co.uk/hindi/rss.xml',
    source_url = 'https://www.bbc.com/hindi',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-pib-hi';

UPDATE news_sources
SET feed_url = 'https://www.livemint.com/rss/economy',
    source_url = 'https://www.livemint.com',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-india-econ';

UPDATE news_sources
SET feed_url = 'https://indianexpress.com/section/technology/feed/',
    source_url = 'https://indianexpress.com',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-india-tech';

UPDATE news_sources
SET feed_url = 'https://indianexpress.com/section/sports/feed/',
    source_url = 'https://indianexpress.com',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-india-sports';

UPDATE news_sources
SET feed_url = 'https://www.bing.com/news/search?q=Gujarat+Ahmedabad+Surat+news&format=rss&mkt=en-in',
    source_url = 'https://www.bing.com/news',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-gujarat-wire';

UPDATE news_sources
SET feed_url = 'https://www.bing.com/news/search?q=Lok+Sabha+Rajya+Sabha+Parliament+India&format=rss&mkt=en-in',
    source_url = 'https://sansad.in',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-parliament-en';

UPDATE news_sources
SET feed_url = 'https://www.bing.com/news/search?q=Parliament+Bill+Lok+Sabha+passed+Rajya+Sabha+India&format=rss&mkt=en-in',
    source_url = 'https://prsindia.org',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-bills-prs';

UPDATE news_sources
SET feed_url = 'https://timesofindia.indiatimes.com/rssfeeds/1898055.cms',
    source_url = 'https://timesofindia.indiatimes.com',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-cat-business';

UPDATE news_sources
SET feed_url = 'https://www.thehindu.com/news/national/feeder/default.rss',
    source_url = 'https://www.thehindu.com',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-cat-politics';

UPDATE news_sources
SET feed_url = 'https://indianexpress.com/section/education/feed/',
    source_url = 'https://indianexpress.com',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-cat-education';

UPDATE news_sources
SET feed_url = 'https://www.bing.com/news/search?q=UPSC+SSC+sarkari+jobs+hiring+India&format=rss&mkt=en-in',
    source_url = 'https://www.bing.com/news',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-cat-jobs';

UPDATE news_sources
SET feed_url = 'https://timesofindia.indiatimes.com/rssfeeds/913168846.cms',
    source_url = 'https://timesofindia.indiatimes.com',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-cat-students';

UPDATE news_sources
SET feed_url = 'https://www.bing.com/news/search?q=India+government+scheme+yojana+PIB&format=rss&mkt=en-in',
    source_url = 'https://www.bing.com/news',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-cat-schemes';

UPDATE news_sources
SET feed_url = 'https://timesofindia.indiatimes.com/rssfeeds/2647163.cms',
    source_url = 'https://timesofindia.indiatimes.com',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-cat-environment';

UPDATE news_sources
SET feed_url = 'https://indianexpress.com/section/entertainment/feed/',
    source_url = 'https://indianexpress.com',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-cat-entertainment';

UPDATE news_sources
SET feed_url = 'https://www.ign.com/rss/articles/feed',
    source_url = 'https://www.ign.com',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-cat-gaming';

UPDATE news_sources
SET feed_url = 'https://timesofindia.indiatimes.com/rssfeeds/2886704.cms',
    source_url = 'https://timesofindia.indiatimes.com',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-cat-lifestyle';

UPDATE news_sources
SET feed_url = 'https://www.livemint.com/rss/auto',
    source_url = 'https://www.livemint.com',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-cat-automobile';

UPDATE news_sources
SET feed_url = 'https://www.bing.com/news/search?q=social+media+Instagram+YouTube+creator+India&format=rss&mkt=en-in',
    source_url = 'https://www.bing.com/news',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-cat-social';

UPDATE news_sources
SET feed_url = 'https://www.bing.com/news/search?q=viral+internet+digital+trend+India&format=rss&mkt=en-in',
    source_url = 'https://www.bing.com/news',
    failure_count = 0,
    updated_at = datetime('now')
WHERE id = 'src-cat-trends';
