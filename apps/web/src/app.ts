import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import {
  getActiveCategories,
  getActiveNewsSources,
  getAllStatesWithCities,
  getArticlesByAuthorId,
  getArticlesBySlugs,
  getArticlesByTagSlug,
  getArticleTranslationSlug,
  getAuthorBySlug,
  getCitiesByStateId,
  getGeoArticles,
  getMacroIndicators,
  getArticleBySlug,
  getArticleSources,
  getDailyAiTokensUsed,
  getEbooks,
  getNovelChapters,
  getNovels,
  getParliamentArticles,
  getParliamentBills,
  getPublishedArticles,
  getRecentNotifications,
  getRetentionStats,
  getStateBySlug,
  logAuditAction,
  pruneOldNewsData,
  savePushSubscription,
  searchArticlesFTS,
  disablePushSubscription,
} from '@t4g/database';
import { fetchLiveGoogleNewsWire } from '@t4g/news-ingestion';
import {
  checkRateLimit,
  hasPermission,
  hashPassword,
  randomTokenHex,
  sanitizeHtml,
  securityHeadersMiddleware,
  sha256Hex,
  validateOutboundUrl,
  verifyPassword,
} from '@t4g/security';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildGoogleNewsSitemapXml,
  buildLlmsTxt,
  buildNewsArticleJsonLd,
  buildOrganizationJsonLd,
  buildRobotsTxt,
  buildRssFeedXml,
  buildSitemapIndexXml,
  buildUrlSetXml,
  buildWebSiteJsonLd,
  parseArticleExtras,
} from '@t4g/seo';
import { BRAND, escapeHtml, estimateReadingTime, slugify } from '@t4g/shared';
import type { Env, SupportedLanguage } from '@t4g/shared';
import {
  renderAdminDashboardBody,
  renderArticlePageBody,
  renderHomePageBody,
  renderLayout,
  renderLegalPageBody,
  renderEbookReaderBody,
  renderListingPageBody,
  renderLiveWireBody,
  renderMacroPulseBar,
  renderNotificationsCenterBody,
  renderNovelChapterBody,
  renderParliamentPageBody,
  renderSavedAndPreferencesBody,
  renderSourcesRegistryBody,
  renderSportsHubBody,
  renderStateOrCityPageBody,
  renderStatesDirectoryBody,
} from '@t4g/ui';
import { runHalfHourlyNewsPipeline } from '@t4g/automation';

interface SessionUser {
  id: string;
  email: string;
  display_name: string;
  role_name: string;
}

type AppVars = { user: SessionUser | null };

export const app = new Hono<{ Bindings: Env; Variables: AppVars }>();

app.use('*', securityHeadersMiddleware());
app.use(
  '/api/*',
  cors({
    origin: (origin) => {
      if (!origin) return BRAND.siteUrl;
      if (origin === BRAND.siteUrl || origin === BRAND.parentUrl || origin.startsWith('http://localhost:')) {
        return origin;
      }
      return BRAND.siteUrl;
    },
    credentials: true,
  })
);

// Session resolution middleware
app.use('*', async (c, next) => {
  const token = getCookie(c, 't4g_session');
  if (token && c.env.DB) {
    const tokenHash = await sha256Hex(token);
    const user = await c.env.DB.prepare(
      `SELECT u.id, u.email, u.display_name, r.name AS role_name
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id
       JOIN roles r ON r.id = u.role_id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now') AND u.is_active = 1
       LIMIT 1`
    )
      .bind(tokenHash)
      .first<SessionUser>();
    c.set('user', user ?? null);
  } else {
    c.set('user', null);
  }
  await next();
});

// ============================================================================
// SEO Discovery: Sitemaps, RSS Feeds, robots.txt, llms.txt
// ============================================================================
app.get('/robots.txt', (c) => {
  return c.text(buildRobotsTxt(c.env.SITE_URL || BRAND.siteUrl), 200, {
    'Cache-Control': 'public, max-age=3600',
  });
});

app.get('/llms.txt', async (c) => {
  const categories = await getActiveCategories(c.env.DB);
  return c.text(buildLlmsTxt(categories, c.env.SITE_URL || BRAND.siteUrl), 200, {
    'Cache-Control': 'public, max-age=3600',
  });
});

app.get('/sitemap.xml', (c) => {
  return c.body(buildSitemapIndexXml(c.env.SITE_URL || BRAND.siteUrl), 200, {
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': 'public, max-age=900',
  });
});

app.get('/news-sitemap.xml', async (c) => {
  const articles = await getPublishedArticles(c.env.DB, { limit: 100 });
  return c.body(buildGoogleNewsSitemapXml(articles, c.env.SITE_URL || BRAND.siteUrl), 200, {
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
  });
});

app.get('/sitemap-articles.xml', async (c) => {
  const siteUrl = c.env.SITE_URL || BRAND.siteUrl;
  const articles = await getPublishedArticles(c.env.DB, { limit: 500 });
  const xml = buildUrlSetXml(
    articles.map((a) => ({
      loc: `${siteUrl}${a.language === 'hi' ? '/hi' : ''}/news/${a.slug}`,
      lastmod: a.updated_at,
      changefreq: 'daily',
      priority: '0.8',
    }))
  );
  return c.body(xml, 200, { 'Content-Type': 'application/xml; charset=utf-8' });
});

app.get('/sitemap-categories.xml', async (c) => {
  const siteUrl = c.env.SITE_URL || BRAND.siteUrl;
  const cats = await getActiveCategories(c.env.DB);
  const xml = buildUrlSetXml(
    cats.map((cat) => ({
      loc: `${siteUrl}/category/${cat.slug}`,
      changefreq: 'hourly',
      priority: '0.7',
    }))
  );
  return c.body(xml, 200, { 'Content-Type': 'application/xml; charset=utf-8' });
});

app.get('/sitemap-pages.xml', (c) => {
  const siteUrl = c.env.SITE_URL || BRAND.siteUrl;
  const staticPaths = [
    '/', '/hi', '/live', '/hi/live', '/sports', '/hi/sports', '/notifications', '/hi/notifications',
    '/states', '/hi/states', '/parliament', '/hi/parliament',
    '/latest', '/hi/latest', '/trending', '/hi/trending',
    '/briefing', '/explainers', '/fact-checks',
    '/ebooks', '/novels', '/sources', '/about', '/contact', '/editorial-policy', '/corrections-policy',
    '/fact-checking-policy', '/ai-disclosure', '/privacy-policy', '/terms', '/grievance',
  ];
  return c.body(
    buildUrlSetXml(staticPaths.map((p) => ({ loc: `${siteUrl}${p}`, changefreq: 'weekly', priority: '0.6' }))),
    200,
    { 'Content-Type': 'application/xml; charset=utf-8' }
  );
});

app.get('/sitemap-ebooks.xml', async (c) => {
  const siteUrl = c.env.SITE_URL || BRAND.siteUrl;
  const ebooks = await getEbooks(c.env.DB, 200);
  return c.body(
    buildUrlSetXml(ebooks.map((b) => ({ loc: `${siteUrl}/ebooks/${b.slug}`, lastmod: b.published_at }))),
    200,
    { 'Content-Type': 'application/xml; charset=utf-8' }
  );
});

app.get('/sitemap-novels.xml', async (c) => {
  const siteUrl = c.env.SITE_URL || BRAND.siteUrl;
  const novels = await getNovels(c.env.DB, 200);
  return c.body(
    buildUrlSetXml(novels.map((n) => ({ loc: `${siteUrl}/novels/${n.slug}`, lastmod: n.published_at }))),
    200,
    { 'Content-Type': 'application/xml; charset=utf-8' }
  );
});

async function serveRss(c: { env: Env; body: (data: string, status: number, headers: Record<string, string>) => Response }, lang: SupportedLanguage, categorySlug?: string) {
  const siteUrl = c.env.SITE_URL || BRAND.siteUrl;
  const articles = await getPublishedArticles(c.env.DB, { language: lang, categorySlug, limit: 30 });
  const xml = buildRssFeedXml({
    title: categorySlug ? `${BRAND.name} — ${categorySlug}` : `${BRAND.name} (${lang.toUpperCase()})`,
    link: categorySlug ? `${siteUrl}/category/${categorySlug}` : siteUrl,
    description: `${BRAND.tagline} — Verified news from ${BRAND.name}`,
    language: lang === 'hi' ? 'hi-IN' : 'en-IN',
    articles,
    siteUrl,
  });
  return c.body(xml, 200, {
    'Content-Type': 'application/rss+xml; charset=utf-8',
    'Cache-Control': 'public, max-age=300',
  });
}

app.get('/rss.xml', (c) => serveRss(c, 'en'));
app.get('/feed.xml', (c) => serveRss(c, 'en'));
app.get('/rss/latest.xml', (c) => serveRss(c, 'en'));
app.get('/hi/rss.xml', (c) => serveRss(c, 'hi'));
app.get('/rss/:category', (c) => {
  const raw = c.req.param('category').replace(/\.xml$/i, '');
  return serveRss(c, 'en', raw);
});

// ============================================================================
// SSR Public Pages (English + Hindi)
// ============================================================================
async function renderHome(c: any, lang: SupportedLanguage) {
  const siteUrl = c.env.SITE_URL || BRAND.siteUrl;
  const [categories, latest, trending, techAi, indiaWorld, editorsPicks, breaking, ebooks, novels, macroIndicators] =
    await Promise.all([
      getActiveCategories(c.env.DB),
      getPublishedArticles(c.env.DB, { language: lang, limit: 12 }),
      getPublishedArticles(c.env.DB, { language: lang, orderBy: 'trending', limit: 4 }),
      getPublishedArticles(c.env.DB, { language: lang, categorySlugs: ['artificial-intelligence', 'technology', 'startups'], limit: 3 }),
      getPublishedArticles(c.env.DB, { language: lang, categorySlugs: ['india', 'india-progress', 'world', 'geopolitics'], limit: 3 }),
      getPublishedArticles(c.env.DB, { language: lang, editorsPickOnly: true, limit: 3 }),
      getPublishedArticles(c.env.DB, { language: lang, breakingOnly: true, limit: 4 }),
      getEbooks(c.env.DB, 4),
      getNovels(c.env.DB, 4),
      getMacroIndicators(c.env.DB),
    ]);

  const tickerArticles = breaking.length > 0 ? breaking : latest.slice(0, 3);
  const html = renderLayout({
    title: lang === 'hi' ? `${BRAND.name} हिन्दी — ताज़ा खबरें और एक्सप्लेनर्स` : `${BRAND.name} — ${BRAND.tagline}`,
    description: 'Verified India, World, AI, Technology, Finance, Education, Space, and Gujarat news and explainers by T4G News.',
    canonicalPath: lang === 'hi' ? '/hi' : '/',
    alternateEnPath: '/',
    alternateHiPath: '/hi',
    switchLangUrl: lang === 'hi' ? '/' : '/hi',
    language: lang,
    categories,
    breakingArticles: tickerArticles,
    siteUrl,
    gscVerification: c.env.GSC_SITE_VERIFICATION,
    cfAnalyticsToken: c.env.CF_WEB_ANALYTICS_TOKEN,
    jsonLd: [buildOrganizationJsonLd(siteUrl), buildWebSiteJsonLd(siteUrl)],
    bodyHtml: renderMacroPulseBar(macroIndicators, lang) + renderHomePageBody({ lang, latest, trending, techAi, indiaWorld, editorsPicks, ebooks, novels }),
  });
  return c.html(html, 200, { 'Cache-Control': 'public, max-age=120, stale-while-revalidate=300' });
}

app.get('/', (c) => renderHome(c, 'en'));
app.get('/hi', (c) => renderHome(c, 'hi'));

async function renderLiveWire(c: any, lang: SupportedLanguage) {
  const activeCategory = c.req.query('category') || undefined;
  const [categories, articles] = await Promise.all([
    getActiveCategories(c.env.DB),
    getPublishedArticles(c.env.DB, { language: lang, categorySlug: activeCategory, hoursAgo: 48, limit: 30 }),
  ]);
  const prefix = lang === 'hi' ? '/hi' : '';
  return c.html(
    renderLayout({
      title: lang === 'hi' ? `लाइव समाचार वायर — ${BRAND.name}` : `Live News Wire — ${BRAND.name}`,
      description: 'Real-time verified news wire updated every 30 minutes on T4G News.',
      canonicalPath: `${prefix}/live`,
      alternateEnPath: '/live',
      alternateHiPath: '/hi/live',
      switchLangUrl: lang === 'hi' ? '/live' : '/hi/live',
      language: lang,
      categories,
      bodyHtml: renderLiveWireBody({ articles, categories, activeCategory, lang }),
    })
  );
}

app.get('/live', (c) => renderLiveWire(c, 'en'));
app.get('/hi/live', (c) => renderLiveWire(c, 'hi'));

async function renderSavedPage(c: any, lang: SupportedLanguage) {
  const categories = await getActiveCategories(c.env.DB);
  const prefix = lang === 'hi' ? '/hi' : '';
  return c.html(
    renderLayout({
      title: lang === 'hi' ? `सहेजे गए लेख और मेरी पसंद — ${BRAND.name}` : `Saved Stories & Topics — ${BRAND.name}`,
      description: 'Manage your bookmarked articles, reading history, and personalized news topics.',
      canonicalPath: `${prefix}/saved`,
      switchLangUrl: lang === 'hi' ? '/saved' : '/hi/saved',
      language: lang,
      noindex: true,
      categories,
      bodyHtml: renderSavedAndPreferencesBody({ categories, lang }),
    })
  );
}

app.get('/saved', (c) => renderSavedPage(c, 'en'));
app.get('/hi/saved', (c) => renderSavedPage(c, 'hi'));

async function renderArticleRoute(c: any, lang: SupportedLanguage) {
  const slug = c.req.param('slug');
  const siteUrl = c.env.SITE_URL || BRAND.siteUrl;
  const [categories, article] = await Promise.all([
    getActiveCategories(c.env.DB),
    getArticleBySlug(c.env.DB, slug, lang),
  ]);

  if (!article) {
    return c.html(
      renderLayout({
        title: `Article Not Found — ${BRAND.name}`,
        description: 'The requested article could not be found.',
        canonicalPath: c.req.path,
        language: lang,
        noindex: true,
        categories,
        bodyHtml: '<div class="empty-state" style="margin:40px 0;"><h1>404 — Article Not Found</h1><p><a class="btn btn-primary" href="/">Return to Homepage</a></p></div>',
      }),
      404
    );
  }

  // Increment legitimate view count asynchronously
  c.executionCtx?.waitUntil(
    c.env.DB.prepare('UPDATE articles SET view_count = view_count + 1 WHERE id = ?').bind(article.id).run()
  );

  const otherLang: SupportedLanguage = lang === 'hi' ? 'en' : 'hi';
  const [sources, related, translatedSlug] = await Promise.all([
    getArticleSources(c.env.DB, article.id),
    getPublishedArticles(c.env.DB, { language: lang, categorySlug: article.category_slug, limit: 4 }),
    getArticleTranslationSlug(c.env.DB, article.id, otherLang),
  ]);

  const extras = parseArticleExtras(article);
  const prefix = lang === 'hi' ? '/hi' : '';
  const enPath = lang === 'en' ? `/news/${article.slug}` : translatedSlug ? `/news/${translatedSlug}` : undefined;
  const hiPath = lang === 'hi' ? `/hi/news/${article.slug}` : translatedSlug ? `/hi/news/${translatedSlug}` : undefined;
  const switchLangUrl = lang === 'hi' ? enPath || '/' : hiPath || '/hi';

  const html = renderLayout({
    title: article.seo_title || `${article.headline} | ${BRAND.name}`,
    description: article.meta_description || article.summary,
    canonicalPath: `${prefix}/news/${article.slug}`,
    alternateEnPath: enPath,
    alternateHiPath: hiPath,
    switchLangUrl,
    language: lang,
    ogType: 'article',
    ogImage: article.featured_image_url,
    categories,
    siteUrl,
    gscVerification: c.env.GSC_SITE_VERIFICATION,
    cfAnalyticsToken: c.env.CF_WEB_ANALYTICS_TOKEN,
    jsonLd: [
      buildNewsArticleJsonLd(article, siteUrl),
      buildBreadcrumbJsonLd([
        { name: 'Home', url: siteUrl },
        { name: article.category_name_en || 'News', url: `${siteUrl}/category/${article.category_slug}` },
        { name: article.headline, url: `${siteUrl}${prefix}/news/${article.slug}` },
      ]),
      buildFaqJsonLd(extras.faq),
    ],
    bodyHtml: renderArticlePageBody({
      article,
      sources,
      related: related.filter((r) => r.id !== article.id),
      siteUrl,
      translatedSlug,
    }),
  });
  return c.html(html, 200, { 'Cache-Control': 'public, max-age=180, stale-while-revalidate=600' });
}

app.get('/news/:slug', (c) => renderArticleRoute(c, 'en'));
app.get('/hi/news/:slug', (c) => renderArticleRoute(c, 'hi'));

const CATEGORY_WIRE_QUERIES: Record<string, { q: string; fallbackUrl: string }> = {
  india: { q: 'India national news', fallbackUrl: 'https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms' },
  world: { q: 'World international news', fallbackUrl: 'https://news.un.org/feed/subscribe/en/news/all/rss.xml' },
  'india-progress': { q: 'India infrastructure ISRO clean energy', fallbackUrl: 'https://feeds.feedburner.com/ndtvnews-india-news' },
  technology: { q: 'India technology software gadgets', fallbackUrl: 'https://indianexpress.com/section/technology/feed/' },
  geopolitics: { q: 'Geopolitics diplomacy India world', fallbackUrl: 'https://news.un.org/feed/subscribe/en/news/all/rss.xml' },
  'artificial-intelligence': { q: 'Artificial intelligence AI models', fallbackUrl: 'https://huggingface.co/blog/feed.xml' },
  business: { q: 'India business Sensex Nifty corporate', fallbackUrl: 'https://timesofindia.indiatimes.com/rssfeeds/1898055.cms' },
  finance: { q: 'India finance RBI banking fintech', fallbackUrl: 'https://www.rbi.org.in/pressreleases_rss.xml' },
  economy: { q: 'India economy GDP RBI UPI inflation', fallbackUrl: 'https://www.livemint.com/rss/economy' },
  startups: { q: 'India startups funding founders', fallbackUrl: 'https://www.livemint.com/rss/companies' },
  politics: { q: 'India politics Parliament Cabinet', fallbackUrl: 'https://www.thehindu.com/news/national/feeder/default.rss' },
  education: { q: 'India education NEP IIT university', fallbackUrl: 'https://indianexpress.com/section/education/feed/' },
  'career-and-jobs': { q: 'UPSC SSC sarkari jobs hiring India', fallbackUrl: 'https://timesofindia.indiatimes.com/rssfeeds/913168846.cms' },
  'student-news': { q: 'CBSE NEET JEE exam results India', fallbackUrl: 'https://timesofindia.indiatimes.com/rssfeeds/913168846.cms' },
  'government-schemes': { q: 'India government scheme yojana PIB', fallbackUrl: 'https://www.thehindu.com/news/national/feeder/default.rss' },
  science: { q: 'Science research discovery space', fallbackUrl: 'https://www.nasa.gov/news-release/feed/' },
  space: { q: 'ISRO NASA space mission rocket', fallbackUrl: 'https://www.nasa.gov/news-release/feed/' },
  environment: { q: 'India climate solar clean energy', fallbackUrl: 'https://timesofindia.indiatimes.com/rssfeeds/2647163.cms' },
  health: { q: 'India health medical WHO wellness', fallbackUrl: 'https://www.who.int/rss-feeds/news-english.xml' },
  sports: { q: 'India cricket sports tournament', fallbackUrl: 'https://indianexpress.com/section/sports/feed/' },
  entertainment: { q: 'India cinema Bollywood OTT entertainment', fallbackUrl: 'https://indianexpress.com/section/entertainment/feed/' },
  gaming: { q: 'Gaming esports PS5 GTA PC games', fallbackUrl: 'https://www.ign.com/rss/articles/feed' },
  lifestyle: { q: 'India lifestyle travel culture wellness', fallbackUrl: 'https://timesofindia.indiatimes.com/rssfeeds/2886704.cms' },
  automobile: { q: 'India EV car bike automobile launch', fallbackUrl: 'https://www.livemint.com/rss/auto' },
  'social-media': { q: 'Social media Instagram YouTube creator India', fallbackUrl: 'https://timesofindia.indiatimes.com/rssfeeds/66949542.cms' },
  'internet-trends': { q: 'Viral internet digital trends India', fallbackUrl: 'https://timesofindia.indiatimes.com/rssfeeds/66949542.cms' },
  gujarat: { q: 'Gujarat Ahmedabad Surat Vadodara Rajkot news', fallbackUrl: 'https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms' },
};

async function renderCategoryRoute(c: any, lang: SupportedLanguage) {
  const slug = c.req.param('slug');
  const page = Math.max(1, parseInt(c.req.query('page') || '1', 10) || 1);
  const pageSize = 18;
  const categories = await getActiveCategories(c.env.DB);
  const cat = categories.find((x) => x.slug === slug);
  if (!cat) return c.notFound();
  const rows = await getPublishedArticles(c.env.DB, {
    language: lang,
    categorySlug: slug,
    limit: pageSize + 1,
    offset: (page - 1) * pageSize,
  });
  const hasNext = rows.length > pageSize;
  const articles = rows.slice(0, pageSize);
  const wireCfg = CATEGORY_WIRE_QUERIES[slug];
  const liveItems =
    page === 1 && articles.length < 3
      ? await fetchLiveGoogleNewsWire(
          lang === 'hi' ? `${cat.name_hi} समाचार` : wireCfg?.q || `${cat.name_en} India news`,
          lang,
          6,
          c.env.CACHE,
          lang === 'hi' ? 'https://feeds.bbci.co.uk/hindi/rss.xml' : wireCfg?.fallbackUrl
        )
      : [];
  const prefix = lang === 'hi' ? '/hi' : '';
  const catName = lang === 'hi' ? cat.name_hi : cat.name_en;
  const catDesc = lang === 'hi' ? cat.description_hi : cat.description_en;

  return c.html(
    renderLayout({
      title: `${catName} ${lang === 'hi' ? 'समाचार' : 'News'} — ${BRAND.name}`,
      description: catDesc || `Latest ${cat.name_en} news and explainers on ${BRAND.name}.`,
      canonicalPath: `${prefix}/category/${slug}`,
      alternateEnPath: `/category/${slug}`,
      alternateHiPath: `/hi/category/${slug}`,
      switchLangUrl: lang === 'hi' ? `/category/${slug}` : `/hi/category/${slug}`,
      language: lang,
      noindex: articles.length === 0 && liveItems.length === 0,
      categories,
      bodyHtml: renderListingPageBody({
        title: catName,
        description: catDesc,
        articles,
        liveItems,
        lang,
        page,
        hasNext,
        basePath: `${prefix}/category/${slug}`,
      }),
    })
  );
}

app.get('/category/:slug', (c) => renderCategoryRoute(c, 'en'));
app.get('/hi/category/:slug', (c) => renderCategoryRoute(c, 'hi'));

// ============================================================================
// India States & Cities + Parliament (Lok Sabha / Rajya Sabha / Bills)
// ============================================================================
async function renderStatesHubRoute(c: any, lang: SupportedLanguage) {
  const [categories, states] = await Promise.all([
    getActiveCategories(c.env.DB),
    getAllStatesWithCities(c.env.DB, lang),
  ]);
  const prefix = lang === 'hi' ? '/hi' : '';
  return c.html(
    renderLayout({
      title: lang === 'hi' ? `भारत के राज्य और शहर समाचार — ${BRAND.name}` : `India States & Cities News — ${BRAND.name}`,
      description: 'Explore regional and local city news across all 28 Indian States and 8 Union Territories.',
      canonicalPath: `${prefix}/states`,
      alternateEnPath: '/states',
      alternateHiPath: '/hi/states',
      switchLangUrl: lang === 'hi' ? '/states' : '/hi/states',
      language: lang,
      categories,
      bodyHtml: renderStatesDirectoryBody({ states, lang }),
    })
  );
}

app.get('/states', (c) => renderStatesHubRoute(c, 'en'));
app.get('/hi/states', (c) => renderStatesHubRoute(c, 'hi'));

async function renderStateRoute(c: any, lang: SupportedLanguage) {
  const stateSlug = c.req.param('stateSlug');
  const customCity = (c.req.query('city') || '').trim();
  const page = Math.max(1, parseInt(c.req.query('page') || '1', 10) || 1);
  const pageSize = 18;
  const [categories, state] = await Promise.all([
    getActiveCategories(c.env.DB),
    getStateBySlug(c.env.DB, stateSlug),
  ]);
  if (!state) return c.notFound();
  const cities = await getCitiesByStateId(c.env.DB, state.id);
  const matchedCity = customCity
    ? cities.find(
        (ct) =>
          ct.slug === customCity.toLowerCase() ||
          ct.name_en.toLowerCase() === customCity.toLowerCase() ||
          ct.name_hi === customCity
      )
    : undefined;

  const rows = await getGeoArticles(c.env.DB, {
    stateSlug: state.slug,
    citySlug: matchedCity?.slug,
    language: lang,
    limit: pageSize + 1,
    offset: (page - 1) * pageSize,
  });
  const hasNext = rows.length > pageSize;
  const articles = rows.slice(0, pageSize);
  const cleanState = state.name_en.replace(/\s*\([^)]*\)/g, '').trim();
  const wireQuery = customCity
    ? lang === 'hi'
      ? `${customCity} ${state.name_hi} समाचार`
      : `${customCity} ${cleanState} news`
    : lang === 'hi'
    ? `${state.name_hi} ${state.capital_hi} समाचार`
    : `${cleanState} ${state.capital_en} news`;

  const liveItems =
    page === 1 && (customCity || articles.length < 4)
      ? await fetchLiveGoogleNewsWire(
          wireQuery,
          lang,
          8,
          c.env.CACHE,
          lang === 'hi' ? 'https://feeds.bbci.co.uk/hindi/rss.xml' : 'https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms'
        )
      : [];
  const prefix = lang === 'hi' ? '/hi' : '';
  const stName = lang === 'hi' ? state.name_hi : state.name_en;

  return c.html(
    renderLayout({
      title: `${customCity ? `${customCity}, ` : ''}${stName} ${lang === 'hi' ? 'समाचार' : 'News'} — ${BRAND.name}`,
      description: `Latest state and city news updates from ${customCity ? `${customCity}, ` : ''}${state.name_en} on ${BRAND.name}.`,
      canonicalPath: `${prefix}/state/${state.slug}`,
      alternateEnPath: `/state/${state.slug}`,
      alternateHiPath: `/hi/state/${state.slug}`,
      switchLangUrl: lang === 'hi' ? `/state/${state.slug}` : `/hi/state/${state.slug}`,
      language: lang,
      categories,
      bodyHtml: renderStateOrCityPageBody({
        state,
        cities,
        activeCity: matchedCity ?? null,
        customCityName: matchedCity ? undefined : customCity || undefined,
        articles,
        liveItems,
        lang,
        page,
        hasNext,
        basePath: `${prefix}/state/${state.slug}`,
      }),
    })
  );
}

app.get('/state/:stateSlug', (c) => renderStateRoute(c, 'en'));
app.get('/hi/state/:stateSlug', (c) => renderStateRoute(c, 'hi'));

async function renderCityRoute(c: any, lang: SupportedLanguage) {
  const stateSlug = c.req.param('stateSlug');
  const citySlug = c.req.param('citySlug');
  const page = Math.max(1, parseInt(c.req.query('page') || '1', 10) || 1);
  const pageSize = 18;
  const [categories, state] = await Promise.all([
    getActiveCategories(c.env.DB),
    getStateBySlug(c.env.DB, stateSlug),
  ]);
  if (!state) return c.notFound();
  const cities = await getCitiesByStateId(c.env.DB, state.id);
  const activeCity = cities.find((ct) => ct.slug === citySlug);
  if (!activeCity) return c.notFound();

  const rows = await getGeoArticles(c.env.DB, {
    stateSlug: state.slug,
    citySlug: activeCity.slug,
    language: lang,
    limit: pageSize + 1,
    offset: (page - 1) * pageSize,
  });
  const hasNext = rows.length > pageSize;
  const articles = rows.slice(0, pageSize);
  const cleanState = state.name_en.replace(/\s*\([^)]*\)/g, '').trim();
  const cleanCity = activeCity.name_en.replace(/\s*\([^)]*\)/g, '').trim();
  const liveItems =
    page === 1 && articles.length < 4
      ? await fetchLiveGoogleNewsWire(
          lang === 'hi' ? `${activeCity.name_hi} ${state.name_hi} समाचार` : `${cleanCity} ${cleanState} news`,
          lang,
          8,
          c.env.CACHE,
          lang === 'hi' ? 'https://feeds.bbci.co.uk/hindi/rss.xml' : 'https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms'
        )
      : [];

  const prefix = lang === 'hi' ? '/hi' : '';
  const cityTitle = lang === 'hi' ? activeCity.name_hi : activeCity.name_en;
  const stTitle = lang === 'hi' ? state.name_hi : state.name_en;

  return c.html(
    renderLayout({
      title: `${cityTitle}, ${stTitle} ${lang === 'hi' ? 'समाचार' : 'News'} — ${BRAND.name}`,
      description: `Latest local news and developments from ${activeCity.name_en}, ${state.name_en} on ${BRAND.name}.`,
      canonicalPath: `${prefix}/state/${state.slug}/${activeCity.slug}`,
      alternateEnPath: `/state/${state.slug}/${activeCity.slug}`,
      alternateHiPath: `/hi/state/${state.slug}/${activeCity.slug}`,
      switchLangUrl: lang === 'hi' ? `/state/${state.slug}/${activeCity.slug}` : `/hi/state/${state.slug}/${activeCity.slug}`,
      language: lang,
      categories,
      bodyHtml: renderStateOrCityPageBody({
        state,
        cities,
        activeCity,
        articles,
        liveItems,
        lang,
        page,
        hasNext,
        basePath: `${prefix}/state/${state.slug}/${activeCity.slug}`,
      }),
    })
  );
}

app.get('/state/:stateSlug/:citySlug', (c) => renderCityRoute(c, 'en'));
app.get('/hi/state/:stateSlug/:citySlug', (c) => renderCityRoute(c, 'hi'));

async function renderParliamentRoute(c: any, lang: SupportedLanguage) {
  const activeHouse = c.req.query('house') || undefined;
  const [categories, articles, bills] = await Promise.all([
    getActiveCategories(c.env.DB),
    getParliamentArticles(c.env.DB, { language: lang, house: activeHouse, limit: 18 }),
    getParliamentBills(c.env.DB, 20),
  ]);
  const wireQuery =
    lang === 'hi'
      ? activeHouse === 'lok_sabha'
        ? 'लोकसभा संसद समाचार'
        : activeHouse === 'rajya_sabha'
        ? 'राज्यसभा संसद समाचार'
        : activeHouse === 'bill'
        ? 'संसद विधेयक बिल कानून'
        : 'लोकसभा राज्यसभा संसद समाचार'
      : activeHouse === 'lok_sabha'
      ? 'Lok Sabha Parliament India news'
      : activeHouse === 'rajya_sabha'
      ? 'Rajya Sabha Parliament India news'
      : activeHouse === 'bill'
      ? 'Parliament Bill Lok Sabha passed Rajya Sabha India'
      : 'Lok Sabha Rajya Sabha Parliament Bill India';

  const liveItems =
    articles.length < 6
      ? await fetchLiveGoogleNewsWire(
          wireQuery,
          lang,
          9,
          c.env.CACHE,
          lang === 'hi' ? 'https://feeds.bbci.co.uk/hindi/rss.xml' : 'https://www.thehindu.com/news/national/feeder/default.rss'
        )
      : [];
  const prefix = lang === 'hi' ? '/hi' : '';

  return c.html(
    renderLayout({
      title: lang === 'hi' ? `संसद ट्रैकर — लोकसभा, राज्यसभा और विधेयक | ${BRAND.name}` : `Parliament Tracker — Lok Sabha, Rajya Sabha & Bills | ${BRAND.name}`,
      description: 'Track Lok Sabha, Rajya Sabha proceedings, Bills (Vidheyak), and new Indian legislation.',
      canonicalPath: `${prefix}/parliament`,
      alternateEnPath: '/parliament',
      alternateHiPath: '/hi/parliament',
      switchLangUrl: lang === 'hi' ? '/parliament' : '/hi/parliament',
      language: lang,
      categories,
      bodyHtml: renderParliamentPageBody({ articles, bills, liveItems, activeHouse, lang }),
    })
  );
}

app.get('/parliament', (c) => renderParliamentRoute(c, 'en'));
app.get('/hi/parliament', (c) => renderParliamentRoute(c, 'hi'));

// Sports Hub (India Cricket, IPL, Football, Olympics, Kabaddi, Hockey, Chess & Esports)
const SPORTS_WIRE_CONFIG: Record<string, { qEn: string; qHi: string; fallbackEn: string; keywords: string[] }> = {
  all: {
    qEn: 'India cricket IPL BCCI Olympics football hockey badminton chess kabaddi sports news',
    qHi: 'भारत क्रिकेट IPL खेल समाचार हॉकी बैडमिंटन ओलंपिक',
    fallbackEn: 'https://www.thehindu.com/sport/feeder/default.rss',
    keywords: [],
  },
  cricket: {
    qEn: 'India cricket team BCCI IPL WPL Test ODI T20 match score',
    qHi: 'भारतीय क्रिकेट टीम BCCI IPL मैच स्कोर',
    fallbackEn: 'https://www.thehindu.com/sport/cricket/feeder/default.rss',
    keywords: ['cricket', 'ipl', 'bcci', 'wpl', 'test', 't20', 'odi', 'kohli', 'rohit', 'bumrah', 'क्रिकेट', 'आईपीएल'],
  },
  football: {
    qEn: 'India football ISL AIFF Indian Super League Durand Cup Sunil Chhetri',
    qHi: 'भारतीय फुटबॉल ISL AIFF मैच समाचार',
    fallbackEn: 'https://www.thehindu.com/sport/football/feeder/default.rss',
    keywords: ['football', 'isl', 'fifa', 'aiff', 'goal', 'soccer', 'फुटबॉल'],
  },
  olympics: {
    qEn: 'India Olympics athletics Neeraj Chopra badminton PV Sindhu hockey wrestling shooting chess Gukesh',
    qHi: 'भारत ओलंपिक एथलेटिक्स नीरज चोपड़ा बैडमिंटन हॉकी शतरंज',
    fallbackEn: 'https://www.thehindu.com/sport/feeder/default.rss',
    keywords: ['olympic', 'athletics', 'neeraj', 'badminton', 'sindhu', 'hockey', 'chess', 'gukesh', 'shooting', 'wrestling', 'ओलंपिक', 'बैडमिंटन', 'हॉकी', 'शतरंज'],
  },
  kabaddi: {
    qEn: 'Pro Kabaddi PKL kho kho national games India traditional sports',
    qHi: 'प्रो कबड्डी PKL राष्ट्रीय खेल भारत',
    fallbackEn: 'https://www.thehindu.com/sport/feeder/default.rss',
    keywords: ['kabaddi', 'pkl', 'kho kho', 'national games', 'कबड्डी'],
  },
  'racquet-chess': {
    qEn: 'India badminton PV Sindhu Lakshya Sen Satwik Chirag tennis Rohan Bopanna chess Gukesh Praggnanandhaa',
    qHi: 'भारत बैडमिंटन पीवी सिंधु लक्ष्य सेन टेनिस शतरंज गुकेश प्रज्ञानंद',
    fallbackEn: 'https://www.thehindu.com/sport/feeder/default.rss',
    keywords: ['badminton', 'tennis', 'chess', 'sindhu', 'lakshya', 'gukesh', 'praggnanandhaa', 'bopanna', 'satwik', 'बैडमिंटन', 'टेनिस', 'शतरंज', 'गुकेश'],
  },
  esports: {
    qEn: 'India esports BGMI Valorant Asian Games gaming tournament',
    qHi: 'भारत ई-स्पोर्ट्स गेमिंग BGMI टूर्नामेंट',
    fallbackEn: 'https://www.ign.com/rss/articles/feed',
    keywords: ['esports', 'bgmi', 'valorant', 'gaming', 'ea sports', 'ई-स्पोर्ट्स', 'गेमिंग'],
  },
};

async function renderSportsRoute(c: any, lang: SupportedLanguage) {
  const sportParam = (c.req.query('sport') || 'all').toLowerCase();
  const activeSport = SPORTS_WIRE_CONFIG[sportParam] ? sportParam : 'all';
  const cfg = SPORTS_WIRE_CONFIG[activeSport]!;
  const slugs = activeSport === 'esports' ? ['sports', 'gaming'] : ['sports'];

  const [categories, rawArticles, liveItems] = await Promise.all([
    getActiveCategories(c.env.DB),
    getPublishedArticles(c.env.DB, { language: lang, categorySlugs: slugs, limit: 30 }),
    fetchLiveGoogleNewsWire(
      lang === 'hi' ? cfg.qHi : cfg.qEn,
      lang,
      12,
      c.env.CACHE,
      lang === 'hi' ? 'https://feeds.bbci.co.uk/hindi/rss.xml' : cfg.fallbackEn
    ),
  ]);

  const filteredArticles =
    cfg.keywords.length === 0
      ? rawArticles.slice(0, 18)
      : rawArticles
          .filter((a) => {
            const hay = `${a.headline} ${a.summary} ${a.category_slug || ''}`.toLowerCase();
            return cfg.keywords.some((kw) => hay.includes(kw));
          })
          .slice(0, 18);

  const prefix = lang === 'hi' ? '/hi' : '';
  return c.html(
    renderLayout({
      title: lang === 'hi' ? `भारत खेल हब — क्रिकेट, IPL, ओलंपिक व लाइव स्कोर | ${BRAND.name}` : `India Sports Hub — Cricket, IPL, Football & Olympics | ${BRAND.name}`,
      description: 'Live Indian sports news coverage: Cricket, BCCI, IPL, Indian Football (ISL), Hockey, Badminton, Chess, Olympics & Kabaddi.',
      canonicalPath: `${prefix}/sports`,
      alternateEnPath: '/sports',
      alternateHiPath: '/hi/sports',
      switchLangUrl: lang === 'hi' ? '/sports' : '/hi/sports',
      language: lang,
      categories,
      bodyHtml: renderSportsHubBody({
        articles: filteredArticles.length ? filteredArticles : rawArticles.slice(0, 12),
        liveItems,
        activeSport,
        lang,
      }),
    })
  );
}

app.get('/sports', (c) => renderSportsRoute(c, 'en'));
app.get('/hi/sports', (c) => renderSportsRoute(c, 'hi'));

async function renderNotificationsRoute(c: any, lang: SupportedLanguage) {
  const [categories, dbNotifs, fallbackArticles] = await Promise.all([
    getActiveCategories(c.env.DB),
    getRecentNotifications(c.env.DB, { language: lang, limit: 25 }),
    getPublishedArticles(c.env.DB, { language: lang, limit: 12 }),
  ]);

  const prefix = lang === 'hi' ? '/hi' : '';
  const notifications = dbNotifs.length
    ? dbNotifs
    : fallbackArticles.map((a) => ({
        id: `art_${a.id}`,
        title: a.headline,
        body: a.summary,
        target_url: `${prefix}/news/${a.slug}`,
        language: a.language,
        category_slug: a.category_slug || 'national',
        is_breaking: a.is_breaking,
        is_read: 0,
        created_at: a.published_at || a.updated_at,
      }));

  return c.html(
    renderLayout({
      title: lang === 'hi' ? `ब्रेकिंग न्यूज़ नोटिफिकेशन व अलर्ट्स | ${BRAND.name}` : `Breaking News Notifications & Alerts | ${BRAND.name}`,
      description: 'Turn on T4G News instant alerts for breaking news, India cricket & sports, Parliament updates, and state news.',
      canonicalPath: `${prefix}/notifications`,
      alternateEnPath: '/notifications',
      alternateHiPath: '/hi/notifications',
      switchLangUrl: lang === 'hi' ? '/notifications' : '/hi/notifications',
      language: lang,
      categories,
      bodyHtml: renderNotificationsCenterBody({ notifications, categories, lang }),
    })
  );
}

app.get('/notifications', (c) => renderNotificationsRoute(c, 'en'));
app.get('/hi/notifications', (c) => renderNotificationsRoute(c, 'hi'));

const sectionRoutes: Array<{ path: string; titleEn: string; titleHi: string; opts: Parameters<typeof getPublishedArticles>[1] }> = [
  { path: '/latest', titleEn: 'Latest News', titleHi: 'ताज़ा खबरें', opts: { orderBy: 'latest' } },
  { path: '/trending', titleEn: 'Trending News', titleHi: 'ट्रेंडिंग न्यूज़', opts: { orderBy: 'trending' } },
  { path: '/breaking', titleEn: 'Breaking News', titleHi: 'ब्रेकिंग न्यूज़', opts: { breakingOnly: true } },
  { path: '/briefing', titleEn: 'Daily News Briefing', titleHi: 'दैनिक समाचार ब्रीफिंग', opts: { articleType: 'briefing' } },
  { path: '/explainers', titleEn: 'Explainers', titleHi: 'एक्सप्लेनर्स', opts: { articleType: 'explainer' } },
  { path: '/fact-checks', titleEn: 'Fact Checks', titleHi: 'फैक्ट चेक', opts: { articleType: 'fact_check' } },
  { path: '/opinion', titleEn: 'Opinion & Analysis', titleHi: 'विचार और विश्लेषण', opts: { articleType: 'opinion' } },
];

for (const sec of sectionRoutes) {
  const handleSection = async (c: any, lang: SupportedLanguage) => {
    const page = Math.max(1, parseInt(c.req.query('page') || '1', 10) || 1);
    const pageSize = 18;
    const [categories, rows] = await Promise.all([
      getActiveCategories(c.env.DB),
      getPublishedArticles(c.env.DB, { ...sec.opts, language: lang, limit: pageSize + 1, offset: (page - 1) * pageSize }),
    ]);
    const hasNext = rows.length > pageSize;
    const articles = rows.slice(0, pageSize);
    const prefix = lang === 'hi' ? '/hi' : '';
    const title = lang === 'hi' ? sec.titleHi : sec.titleEn;

    return c.html(
      renderLayout({
        title: `${title} — ${BRAND.name}`,
        description: `${sec.titleEn} on ${BRAND.name}.`,
        canonicalPath: `${prefix}${sec.path}`,
        alternateEnPath: sec.path,
        alternateHiPath: `/hi${sec.path}`,
        switchLangUrl: lang === 'hi' ? sec.path : `/hi${sec.path}`,
        language: lang,
        categories,
        bodyHtml: renderListingPageBody({
          title,
          articles,
          lang,
          page,
          hasNext,
          basePath: `${prefix}${sec.path}`,
        }),
      })
    );
  };
  app.get(sec.path, (c) => handleSection(c, 'en'));
  app.get(`/hi${sec.path}`, (c) => handleSection(c, 'hi'));
}

async function renderSearchRoute(c: any, langDefault: SupportedLanguage) {
  const q = (c.req.query('q') || '').trim();
  const langQuery = c.req.query('lang');
  const lang = (langQuery === 'hi' ? 'hi' : langQuery === 'en' ? 'en' : langDefault === 'hi' ? 'hi' : undefined) as
    | SupportedLanguage
    | undefined;
  const uiLang: SupportedLanguage = langDefault;
  const page = Math.max(1, parseInt(c.req.query('page') || '1', 10) || 1);
  const pageSize = 18;
  const [categories, rows] = await Promise.all([
    getActiveCategories(c.env.DB),
    q ? searchArticlesFTS(c.env.DB, q, { language: lang, limit: pageSize + 1, offset: (page - 1) * pageSize }) : Promise.resolve([]),
  ]);
  const hasNext = rows.length > pageSize;
  const articles = rows.slice(0, pageSize);
  const wireLang: SupportedLanguage = lang || uiLang;
  const liveItems =
    q && page === 1 && articles.length < 3
      ? await fetchLiveGoogleNewsWire(
          wireLang === 'hi' ? `${q} समाचार` : `${q} news`,
          wireLang,
          8,
          c.env.CACHE,
          wireLang === 'hi' ? 'https://feeds.bbci.co.uk/hindi/rss.xml' : undefined
        )
      : [];
  const prefix = uiLang === 'hi' ? '/hi' : '';
  return c.html(
    renderLayout({
      title: q ? `Search: ${q} — ${BRAND.name}` : `Search — ${BRAND.name}`,
      description: `Search verified articles and explainers on ${BRAND.name}.`,
      canonicalPath: `${prefix}/search`,
      switchLangUrl: uiLang === 'hi' ? `/search${q ? `?q=${encodeURIComponent(q)}` : ''}` : `/hi/search${q ? `?q=${encodeURIComponent(q)}` : ''}`,
      language: uiLang,
      noindex: true,
      categories,
      bodyHtml: renderListingPageBody({
        title: q ? (uiLang === 'hi' ? `"${q}" के लिए खोज परिणाम` : `Search results for "${q}"`) : uiLang === 'hi' ? 'T4G न्यूज़ खोजें' : 'Search T4G News',
        articles,
        liveItems,
        query: q,
        lang: uiLang,
        selectedLang: langQuery === 'hi' || langQuery === 'en' ? langQuery : '',
        categories,
        page,
        hasNext,
        basePath: `${prefix}/search`,
      }),
    })
  );
}

app.get('/search', (c) => renderSearchRoute(c, 'en'));
app.get('/hi/search', (c) => renderSearchRoute(c, 'hi'));

app.get('/ebooks', async (c) => {
  const [categories, ebooks] = await Promise.all([getActiveCategories(c.env.DB), getEbooks(c.env.DB, 30)]);
  return c.html(
    renderLayout({
      title: `Ebooks Library — ${BRAND.name}`,
      description: 'Original, licensed, and public-domain educational ebooks on T4G News.',
      canonicalPath: '/ebooks',
      categories,
      bodyHtml: `<section style="margin:24px 0;"><h1>Ebooks Library</h1>${
        ebooks.length
          ? `<div class="grid-cards">${ebooks
              .map(
                (b) => `<div class="card"><div class="card-body"><span class="badge">${escapeHtml(b.license_type || '')}</span><h2 class="card-title"><a href="/ebooks/${escapeHtml(b.slug || '')}">${escapeHtml(b.title || '')}</a></h2><p class="card-summary">${escapeHtml(b.description || '')}</p><div class="card-meta">${escapeHtml(b.author_name || '')} &middot; ${b.reading_time_minutes} min</div></div></div>`
              )
              .join('')}</div>`
          : '<div class="empty-state">Our curated digital ebooks collection is coming soon. Explore <a href="/explainers" style="text-decoration:underline;">T4G Explainers</a> in the meantime.</div>'
      }</section>`,
    })
  );
});

app.get('/novels', async (c) => {
  const [categories, novels] = await Promise.all([getActiveCategories(c.env.DB), getNovels(c.env.DB, 30)]);
  return c.html(
    renderLayout({
      title: `Novels Library — ${BRAND.name}`,
      description: 'Original and public-domain serialized novels on T4G News.',
      canonicalPath: '/novels',
      categories,
      bodyHtml: `<section style="margin:24px 0;"><h1>Novels Library</h1>${
        novels.length
          ? `<div class="grid-cards">${novels
              .map(
                (n) => `<div class="card"><div class="card-body"><span class="badge">${escapeHtml(n.genre || '')}</span><h2 class="card-title"><a href="/novels/${escapeHtml(n.slug || '')}">${escapeHtml(n.title || '')}</a></h2><p class="card-summary">${escapeHtml(n.synopsis || '')}</p><div class="card-meta">${escapeHtml(n.author_name || '')}</div></div></div>`
              )
              .join('')}</div>`
          : '<div class="empty-state">Serialized original and public-domain stories are launching soon. Browse <a href="/latest" style="text-decoration:underline;">Latest News</a> in the meantime.</div>'
      }</section>`,
    })
  );
});

app.get('/novels/:slug', async (c) => {
  const slug = c.req.param('slug');
  const [categories, novel] = await Promise.all([
    getActiveCategories(c.env.DB),
    c.env.DB.prepare("SELECT * FROM novels WHERE slug = ? AND status IN ('published', 'completed') LIMIT 1").bind(slug).first<any>(),
  ]);
  if (!novel) return c.notFound();
  const chapters = await getNovelChapters(c.env.DB, novel.id);
  return c.html(
    renderLayout({
      title: `${novel.title} — ${BRAND.name}`,
      description: novel.synopsis,
      canonicalPath: `/novels/${slug}`,
      categories,
      bodyHtml: `<section class="article-wrap"><h1>${escapeHtml(novel.title || '')}</h1><p>${escapeHtml(novel.synopsis || '')}</p><h2>Chapters</h2><ul>${chapters
        .map((ch) => `<li><a href="/novels/${slug}/chapter-${ch.chapter_number}">Chapter ${ch.chapter_number}: ${escapeHtml(ch.title || '')}</a></li>`)
        .join('')}</ul></section>`,
    })
  );
});

app.get('/admin', async (c) => {
  const categories = await getActiveCategories(c.env.DB);
  return c.html(
    renderLayout({
      title: `Newsroom Admin — ${BRAND.name}`,
      description: 'T4G News Administration & Automation Dashboard',
      canonicalPath: '/admin',
      noindex: true,
      categories,
      bodyHtml: renderAdminDashboardBody(Boolean(c.env.MEDIA)),
    })
  );
});

app.get('/account', async (c) => {
  const categories = await getActiveCategories(c.env.DB);
  const user = c.get('user');
  const hasGoogleOAuth = Boolean(c.env.GOOGLE_OAUTH_CLIENT_ID);
  return c.html(
    renderLayout({
      title: `Reader Account — ${BRAND.name}`,
      description: 'Manage your saved articles, preferences, data export, and account settings.',
      canonicalPath: '/account',
      noindex: true,
      categories,
      bodyHtml: `<section class="article-wrap"><h1>Reader Account</h1>${
        user
          ? `<div class="callout" style="margin-bottom:20px;">
               <p style="margin:0 0 12px;">Signed in as <strong>${escapeHtml(user.display_name || '')}</strong> (${escapeHtml(user.email || '')}) &middot; Role: <span class="badge">${escapeHtml(user.role_name || '')}</span></p>
               <div style="display:flex;gap:10px;flex-wrap:wrap;">
                 <a class="btn btn-primary btn-sm" href="/saved">Saved Articles &amp; Topics</a>
                 <a class="btn btn-sm" href="/api/user/export">Export My Data (JSON)</a>
                 ${['admin', 'editor', 'author', 'reviewer'].includes(user.role_name) ? '<a class="btn btn-sm" href="/admin">Newsroom Admin</a>' : ''}
                 <button class="btn btn-sm" onclick="fetch('/api/auth/logout',{method:'POST'}).then(()=>location.reload())">Sign Out</button>
                 <button class="btn btn-sm" style="color:var(--accent);" onclick="if(confirm('Permanently delete your account and personal data?'))fetch('/api/user/delete',{method:'DELETE'}).then(()=>location.reload())">Delete Account</button>
               </div>
             </div>`
          : `<p>Reading news on T4G News never requires an account. Sign in or create a free account to sync bookmarks across devices, or visit <a href="/saved" style="text-decoration:underline;">Saved &amp; Topics</a> anytime.</p>
             <div class="pill-row">
               <button class="pill-btn active" type="button" id="tab-signin">Sign In</button>
               <button class="pill-btn" type="button" id="tab-register">Create Account</button>
             </div>
             <form id="user-login" class="card" style="padding:20px;display:grid;gap:10px;max-width:420px;">
               <input class="input" type="email" name="email" required placeholder="Email" />
               <input class="input" type="password" name="password" required placeholder="Password" />
               <button class="btn btn-primary" type="submit">Sign In</button>
               ${hasGoogleOAuth ? '<a class="btn" href="/api/auth/google">Continue with Google</a>' : ''}
               <div id="user-login-msg" style="font-size:13px;color:var(--accent);"></div>
             </form>
             <form id="user-register" class="card" style="padding:20px;display:none;gap:10px;max-width:420px;">
               <input class="input" type="text" name="display_name" required placeholder="Display Name" />
               <input class="input" type="email" name="email" required placeholder="Email" />
               <input class="input" type="password" name="password" required minlength="10" placeholder="Password (min 10 chars)" />
               <button class="btn btn-primary" type="submit">Create Reader Account</button>
               <div id="user-register-msg" style="font-size:13px;color:var(--accent);"></div>
             </form>
             <script>
               (function(){
                 const tIn = document.getElementById('tab-signin');
                 const tReg = document.getElementById('tab-register');
                 const fIn = document.getElementById('user-login');
                 const fReg = document.getElementById('user-register');
                 tIn?.addEventListener('click', ()=>{ tIn.classList.add('active'); tReg.classList.remove('active'); fIn.style.display='grid'; fReg.style.display='none'; });
                 tReg?.addEventListener('click', ()=>{ tReg.classList.add('active'); tIn.classList.remove('active'); fReg.style.display='grid'; fIn.style.display='none'; });
                 fIn?.addEventListener('submit', async e => {
                   e.preventDefault();
                   const f = new FormData(e.target);
                   const r = await fetch('/api/auth/login', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({email:f.get('email'),password:f.get('password')}) });
                   const d = await r.json();
                   if (r.ok) location.reload();
                   else document.getElementById('user-login-msg').textContent = d.error || 'Invalid credentials';
                 });
                 fReg?.addEventListener('submit', async e => {
                   e.preventDefault();
                   const f = new FormData(e.target);
                   const payload = { display_name: f.get('display_name'), email: f.get('email'), password: f.get('password') };
                   const r = await fetch('/api/auth/register', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
                   const d = await r.json();
                   if (r.ok) {
                     await fetch('/api/auth/login', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({email:payload.email,password:payload.password}) });
                     location.reload();
                   } else {
                     document.getElementById('user-register-msg').textContent = d.error || 'Could not register';
                   }
                 });
               })();
             </script>`
      }</section>`,
    })
  );
});

app.get('/newsletter', async (c) => {
  const categories = await getActiveCategories(c.env.DB);
  return c.html(
    renderLayout({
      title: `Newsletter — ${BRAND.name}`,
      description: 'Subscribe to T4G News Daily Briefing.',
      canonicalPath: '/newsletter',
      categories,
      bodyHtml: `<section class="article-wrap"><h1>T4G Daily Briefing Newsletter</h1><p>Get concise, verified India, Tech, AI, and Career updates delivered to your inbox.</p><form id="nl-page-form" class="card" style="padding:20px;display:grid;gap:10px;max-width:460px;"><input class="input" type="email" name="email" required placeholder="you@example.com" /><select class="select" name="frequency"><option value="daily">Daily Briefing</option><option value="weekly">Weekly Digest</option></select><button class="btn btn-primary" type="submit">Subscribe</button><div id="nl-page-msg"></div></form><script>document.getElementById('nl-page-form')?.addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.target);const r=await fetch('/api/newsletter/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:f.get('email'),frequency:f.get('frequency')})});const d=await r.json();document.getElementById('nl-page-msg').textContent=d.message||'Subscribed!';});</script></section>`,
    })
  );
});

// Legal & Transparency routes
const legalSlugs = [
  'about', 'contact', 'privacy-policy', 'terms', 'editorial-policy',
  'corrections-policy', 'fact-checking-policy', 'ai-disclosure',
  'copyright-policy', 'content-removal', 'advertising-disclosure',
  'affiliate-disclosure', 'grievance',
];
for (const slug of legalSlugs) {
  app.get(`/${slug}`, async (c) => {
    const categories = await getActiveCategories(c.env.DB);
    const page = renderLegalPageBody(slug);
    return c.html(
      renderLayout({
        title: `${page.title} — ${BRAND.name}`,
        description: page.description,
        canonicalPath: `/${slug}`,
        categories,
        bodyHtml: `<article class="article-wrap">${page.html}</article>`,
      })
    );
  });
}

// ============================================================================
// REST API Endpoints (/api/*)
// ============================================================================
app.get('/api/health', async (c) => {
  const tokensToday = await getDailyAiTokensUsed(c.env.DB);
  return c.json({
    status: 'ok',
    service: 't4g-news-web',
    ai_provider: 'gemini',
    gemini_configured: Boolean(c.env.GEMINI_API_KEY),
    ai_tokens_today: tokensToday,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/articles', async (c) => {
  const lang = (c.req.query('lang') === 'hi' ? 'hi' : 'en') as SupportedLanguage;
  const categorySlug = c.req.query('category') || undefined;
  const categoriesParam = c.req.query('categories') || '';
  const categorySlugs = categoriesParam
    ? categoriesParam.split(',').map((s) => s.trim()).filter(Boolean)
    : undefined;
  const limit = parseInt(c.req.query('limit') || '12', 10);
  const articles = await getPublishedArticles(c.env.DB, { language: lang, categorySlug, categorySlugs, limit });
  return c.json({ articles });
});

app.get('/api/articles/by-slugs', async (c) => {
  const raw = c.req.query('slugs') || '';
  const slugs = raw.split(',').map((s) => s.trim()).filter(Boolean);
  const articles = await getArticlesBySlugs(c.env.DB, slugs);
  return c.json({ articles });
});

app.get('/api/states', async (c) => {
  const lang = (c.req.query('lang') === 'hi' ? 'hi' : 'en') as SupportedLanguage;
  const states = await getAllStatesWithCities(c.env.DB, lang);
  return c.json({ states });
});

app.get('/api/parliament', async (c) => {
  const lang = (c.req.query('lang') === 'hi' ? 'hi' : 'en') as SupportedLanguage;
  const house = c.req.query('house') || undefined;
  const [articles, bills] = await Promise.all([
    getParliamentArticles(c.env.DB, { language: lang, house, limit: 20 }),
    getParliamentBills(c.env.DB, 20),
  ]);
  return c.json({ articles, bills });
});

app.get('/api/auth/me', (c) => {
  const user = c.get('user');
  return c.json({ authenticated: Boolean(user), user: user ?? null });
});

app.post('/api/newsletter/subscribe', async (c) => {
  const ip = c.req.header('CF-Connecting-IP') || 'unknown';
  const rl = await checkRateLimit(c.env.CACHE, `nl:${ip}`, 5, 3600);
  if (!rl.allowed) return c.json({ error: 'Too many requests' }, 429);

  const body = await c.req.json<{ email?: string; language?: string; frequency?: string }>();
  const email = (body.email || '').trim().toLowerCase();
  if (!email.includes('@')) return c.json({ error: 'Valid email is required' }, 400);

  await c.env.DB.prepare(
    `INSERT OR IGNORE INTO newsletters (id, email, language, frequency, status, unsubscribe_token)
     VALUES (?, ?, ?, ?, 'active', ?)`
  )
    .bind(`nl_${randomTokenHex(6)}`, email, body.language || 'en', body.frequency || 'daily', randomTokenHex(16))
    .run();

  return c.json({ ok: true, message: 'Subscribed to T4G Daily Briefing.' });
});

app.post('/api/contact', async (c) => {
  const body = await c.req.json<{
    submission_type?: string;
    name?: string;
    email?: string;
    subject?: string;
    message?: string;
  }>();
  if (!body.name || !body.email || !body.message) {
    return c.json({ error: 'Name, email, and message are required' }, 400);
  }
  await c.env.DB.prepare(
    `INSERT INTO contact_submissions (id, submission_type, name, email, subject, message)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(
      `msg_${randomTokenHex(6)}`,
      body.submission_type || 'contact',
      body.name.slice(0, 120),
      body.email.slice(0, 180),
      (body.subject || 'General').slice(0, 200),
      body.message.slice(0, 4000)
    )
    .run();
  return c.json({ ok: true });
});

app.post('/api/articles/:id/corrections', async (c) => {
  const articleId = c.req.param('id');
  const body = await c.req.json<{ reporter_email?: string; issue_description?: string }>();
  if (!body.issue_description || body.issue_description.trim().length < 10) {
    return c.json({ error: 'Please describe the issue in at least 10 characters' }, 400);
  }
  await c.env.DB.prepare(
    `INSERT INTO corrections (id, article_id, reporter_email, issue_description)
     VALUES (?, ?, ?, ?)`
  )
    .bind(`cor_${randomTokenHex(6)}`, articleId, body.reporter_email || null, body.issue_description.slice(0, 2000))
    .run();
  return c.json({ ok: true });
});

// Notification Alerts & Push Subscription APIs
app.get('/api/notifications/vapid-key', (c) => {
  return c.json({ publicKey: c.env.VAPID_PUBLIC_KEY || null });
});

app.get('/api/notifications', async (c) => {
  const langParam = c.req.query('lang');
  const lang: SupportedLanguage | undefined = langParam === 'hi' ? 'hi' : langParam === 'en' ? 'en' : undefined;
  const limit = Math.min(30, Math.max(1, parseInt(c.req.query('limit') || '12', 10) || 12));
  const topicsRaw = (c.req.query('topics') || '').trim();
  const topics = topicsRaw
    ? topicsRaw
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    : [];

  let rows = await getRecentNotifications(c.env.DB, { language: lang, limit: 30 });
  if (!rows.length) {
    const articles = await getPublishedArticles(c.env.DB, { language: lang || 'en', limit: 15 });
    const prefix = lang === 'hi' ? '/hi' : '';
    rows = articles.map((a) => ({
      id: `art_${a.id}`,
      title: a.headline,
      body: a.summary,
      target_url: `${prefix}/news/${a.slug}`,
      language: a.language,
      category_slug: a.category_slug || 'national',
      is_breaking: a.is_breaking,
      is_read: 0,
      created_at: a.published_at || a.updated_at,
    }));
  }

  const filtered =
    topics.length > 0
      ? rows.filter((n) => (topics.includes('breaking') && n.is_breaking === 1) || topics.includes(n.category_slug))
      : rows;

  return c.json({ notifications: (filtered.length ? filtered : rows).slice(0, limit) });
});

app.post('/api/notifications/subscribe', async (c) => {
  const body = await c.req.json<{
    subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
    language?: string;
    topics?: string[];
  }>();
  const endpoint = (body.subscription?.endpoint || '').trim();
  if (!endpoint || (!endpoint.startsWith('https://') && !endpoint.startsWith('local://'))) {
    return c.json({ error: 'Valid subscription endpoint is required' }, 400);
  }
  const lang: SupportedLanguage = body.language === 'hi' ? 'hi' : 'en';
  const topics = Array.isArray(body.topics) && body.topics.length ? body.topics.slice(0, 12) : ['breaking', 'national', 'sports'];
  const id = `sub_${await sha256Hex(endpoint)}`.slice(0, 48);

  await savePushSubscription(c.env.DB, {
    id,
    endpoint,
    p256dh: body.subscription?.keys?.p256dh || undefined,
    auth: body.subscription?.keys?.auth || undefined,
    language: lang,
    topics,
    userAgent: c.req.header('User-Agent')?.slice(0, 200) || undefined,
  });

  return c.json({ ok: true, id, language: lang, topics });
});

app.post('/api/notifications/unsubscribe', async (c) => {
  const body = await c.req.json<{ endpoint?: string }>();
  const endpoint = (body.endpoint || '').trim();
  if (!endpoint) return c.json({ error: 'Endpoint required' }, 400);
  await disablePushSubscription(c.env.DB, endpoint);
  return c.json({ ok: true });
});

// Auth endpoints
app.post('/api/auth/register', async (c) => {
  const body = await c.req.json<{ email?: string; password?: string; display_name?: string }>();
  const email = (body.email || '').trim().toLowerCase();
  if (!email.includes('@') || !body.password || body.password.length < 10) {
    return c.json({ error: 'Valid email and password (min 10 chars) required' }, 400);
  }
  const isBootstrap = email === c.env.ADMIN_BOOTSTRAP_EMAIL?.toLowerCase();
  if (isBootstrap && (!c.env.SESSION_SECRET || c.req.header('Authorization') !== `Bearer ${c.env.SESSION_SECRET}`)) {
    return c.json({ error: 'Administrator authorization required' }, 403);
  }
  const { hash, salt } = await hashPassword(body.password);
  const roleId = isBootstrap ? 1 : 5;
  const userId = `usr_${randomTokenHex(8)}`;
  try {
    await c.env.DB.prepare(
      `INSERT INTO users (id, email, password_hash, password_salt, display_name, role_id)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(userId, email, hash, salt, (body.display_name || email.split('@', 1)[0] || email).slice(0, 80), roleId)
      .run();
  } catch {
    return c.json({ error: 'Email already registered' }, 409);
  }
  return c.json({ ok: true, user_id: userId, role_id: roleId }, 201);
});

app.post('/api/auth/login', async (c) => {
  const ip = c.req.header('CF-Connecting-IP') || 'unknown';
  const rl = await checkRateLimit(c.env.CACHE, `login:${ip}`, 10, 900);
  if (!rl.allowed) return c.json({ error: 'Too many login attempts. Try again later.' }, 429);

  const body = await c.req.json<{ email?: string; password?: string }>();
  const email = (body.email || '').trim().toLowerCase();
  const user = await c.env.DB.prepare(
    `SELECT u.id, u.email, u.password_hash, u.password_salt, u.display_name, r.name AS role_name
     FROM users u JOIN roles r ON r.id = u.role_id
     WHERE u.email = ? AND u.is_active = 1 LIMIT 1`
  )
    .bind(email)
    .first<any>();

  if (!user || !user.password_hash || !user.password_salt) {
    return c.json({ error: 'Invalid email or password' }, 401);
  }
  const ok = await verifyPassword(body.password || '', user.password_hash, user.password_salt);
  if (!ok) return c.json({ error: 'Invalid email or password' }, 401);

  const rawToken = randomTokenHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const csrfToken = randomTokenHex(16);
  await c.env.DB.prepare(
    `INSERT INTO user_sessions (id, user_id, token_hash, csrf_token, expires_at)
     VALUES (?, ?, ?, ?, datetime('now', '+7 days'))`
  )
    .bind(`ses_${randomTokenHex(8)}`, user.id, tokenHash, csrfToken)
    .run();

  setCookie(c, 't4g_session', rawToken, {
    httpOnly: true,
    secure: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: 7 * 86400,
  });

  return c.json({ ok: true, user: { id: user.id, email: user.email, display_name: user.display_name, role: user.role_name } });
});

app.post('/api/auth/logout', async (c) => {
  const token = getCookie(c, 't4g_session');
  if (token) {
    const tokenHash = await sha256Hex(token);
    await c.env.DB.prepare('DELETE FROM user_sessions WHERE token_hash = ?').bind(tokenHash).run();
  }
  deleteCookie(c, 't4g_session', { path: '/' });
  return c.json({ ok: true });
});

app.post('/api/user/bookmarks', async (c) => {
  const user = c.get('user');
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  const body = await c.req.json<{ item_type: string; item_id: string }>();
  await c.env.DB.prepare('INSERT OR IGNORE INTO bookmarks (user_id, item_type, item_id) VALUES (?, ?, ?)')
    .bind(user.id, body.item_type, body.item_id)
    .run();
  return c.json({ ok: true });
});

app.get('/api/user/export', async (c) => {
  const user = c.get('user');
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  const bookmarks = (await c.env.DB.prepare('SELECT * FROM bookmarks WHERE user_id = ?').bind(user.id).all()).results;
  const history = (await c.env.DB.prepare('SELECT * FROM reading_history WHERE user_id = ? LIMIT 100').bind(user.id).all()).results;
  return c.json({ profile: user, bookmarks, reading_history: history });
});

// ============================================================================
// Protected Admin & Editorial APIs (/api/admin/*)
// ============================================================================
app.use('/api/admin/*', async (c, next) => {
  const user = c.get('user');
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  if (!hasPermission(user.role_name, 'articles:create') && !hasPermission(user.role_name, 'audit:view')) {
    return c.json({ error: 'Insufficient permissions' }, 403);
  }
  await next();
});

app.get('/api/admin/overview', async (c) => {
  const [pub, pend, draft, srcs, tokensToday, categories, pendingList, recentArticles, sources, jobs, retention] = await Promise.all([
    c.env.DB.prepare("SELECT COUNT(*) AS n FROM articles WHERE workflow_status IN ('published','updated','corrected')").first<{ n: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) AS n FROM articles WHERE workflow_status = 'pending_review'").first<{ n: number }>(),
    c.env.DB.prepare("SELECT COUNT(*) AS n FROM articles WHERE workflow_status = 'draft'").first<{ n: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) AS n FROM news_sources WHERE is_active = 1').first<{ n: number }>(),
    getDailyAiTokensUsed(c.env.DB),
    getActiveCategories(c.env.DB),
    c.env.DB.prepare("SELECT id, headline, review_reasons, created_at FROM articles WHERE workflow_status = 'pending_review' ORDER BY created_at DESC LIMIT 25").all(),
    c.env.DB.prepare("SELECT id, slug, language, headline, workflow_status, is_breaking, is_editors_pick, published_at FROM articles ORDER BY created_at DESC LIMIT 20").all(),
    c.env.DB.prepare('SELECT id, name, reliability_tier, is_active, failure_count, last_success_at FROM news_sources ORDER BY name ASC').all(),
    c.env.DB.prepare('SELECT * FROM automation_jobs ORDER BY started_at DESC LIMIT 15').all(),
    getRetentionStats(c.env.DB, 7),
  ]);

  return c.json({
    metrics: {
      published_articles: pub?.n ?? 0,
      pending_review: pend?.n ?? 0,
      draft_articles: draft?.n ?? 0,
      active_sources: srcs?.n ?? 0,
      ai_tokens_today: tokensToday,
      last_job_status: (jobs.results?.[0] as any)?.status ?? 'Never',
    },
    retention,
    categories,
    pending: pendingList.results ?? [],
    recentArticles: recentArticles.results ?? [],
    sources: sources.results ?? [],
    jobs: jobs.results ?? [],
  });
});

app.post('/api/admin/articles/bulk-approve', async (c) => {
  const user = c.get('user')!;
  if (!hasPermission(user.role_name, 'articles:publish')) {
    return c.json({ error: 'Publish permission required' }, 403);
  }
  const res = await c.env.DB.prepare(
    `UPDATE articles
     SET workflow_status = 'published', published_at = COALESCE(published_at, datetime('now')), updated_at = datetime('now')
     WHERE workflow_status = 'pending_review'`
  ).run();
  const approved = res.meta?.changes ?? 0;
  await logAuditAction(c.env.DB, {
    actorUserId: user.id,
    action: 'articles_bulk_approved',
    entityType: 'article',
    details: { approved },
  });
  return c.json({ ok: true, approved });
});

app.patch('/api/admin/articles/:id/flags', async (c) => {
  const user = c.get('user')!;
  if (!hasPermission(user.role_name, 'articles:edit')) {
    return c.json({ error: 'Edit permission required' }, 403);
  }
  const id = c.req.param('id');
  const body = await c.req.json<{ is_breaking?: number; is_editors_pick?: number }>();
  if (typeof body.is_breaking === 'number') {
    await c.env.DB.prepare("UPDATE articles SET is_breaking = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(body.is_breaking ? 1 : 0, id)
      .run();
  }
  if (typeof body.is_editors_pick === 'number') {
    await c.env.DB.prepare("UPDATE articles SET is_editors_pick = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(body.is_editors_pick ? 1 : 0, id)
      .run();
  }
  return c.json({ ok: true });
});

app.delete('/api/admin/articles/:id', async (c) => {
  const user = c.get('user')!;
  if (!hasPermission(user.role_name, 'articles:archive')) {
    return c.json({ error: 'Archive/Delete permission required' }, 403);
  }
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM articles WHERE id = ?').bind(id).run();
  await logAuditAction(c.env.DB, {
    actorUserId: user.id,
    action: 'article_deleted',
    entityType: 'article',
    entityId: id,
  });
  return c.json({ ok: true });
});

app.post('/api/admin/retention/cleanup', async (c) => {
  const user = c.get('user')!;
  if (!hasPermission(user.role_name, 'automation:manage')) {
    return c.json({ error: 'Automation permission required' }, 403);
  }
  const result = await pruneOldNewsData(c.env.DB, 7);
  await logAuditAction(c.env.DB, {
    actorUserId: user.id,
    action: 'retention_cleanup',
    entityType: 'database',
    details: result as unknown as Record<string, unknown>,
  });
  return c.json({ ok: true, ...result });
});

app.post('/api/admin/articles', async (c) => {
  const user = c.get('user')!;
  if (!hasPermission(user.role_name, 'articles:create')) return c.json({ error: 'Create permission required' }, 403);
  const body = await c.req.json<Record<string, string>>();
  if (!body.headline || !body.summary || !body.body_html) {
    return c.json({ error: 'headline, summary, and body_html are required' }, 400);
  }
  const cat = await c.env.DB.prepare('SELECT id FROM categories WHERE slug = ? LIMIT 1')
    .bind(body.category_slug || 'india')
    .first<{ id: number }>();
  const id = `art_${randomTokenHex(8)}`;
  const slug = `${slugify(body.headline)}-${id.slice(-5)}`;
  const status = body.workflow_status === 'published' && hasPermission(user.role_name, 'articles:publish') ? 'published' : 'draft';
  const safeBody = sanitizeHtml(body.body_html);

  await c.env.DB.prepare(
    `INSERT INTO articles (
      id, slug, language, headline, subheading, summary, body_html, article_type,
      category_id, author_id, reading_time_minutes, seo_title, meta_description,
      workflow_status, verification_status, is_ai_assisted, published_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 't4g-editorial-desk', ?, ?, ?, ?, 'editorial_reviewed', 0, ?)`
  )
    .bind(
      id,
      slug,
      body.language === 'hi' ? 'hi' : 'en',
      body.headline.trim(),
      (body.subheading || '').trim(),
      body.summary.trim(),
      safeBody,
      body.article_type || 'news',
      cat?.id ?? 1,
      estimateReadingTime(safeBody),
      `${body.headline.trim()} | T4G News`.slice(0, 70),
      body.summary.trim().slice(0, 160),
      status,
      status === 'published' ? new Date().toISOString() : null
    )
    .run();

  await logAuditAction(c.env.DB, {
    actorUserId: user.id,
    action: 'article_created',
    entityType: 'article',
    entityId: id,
    details: { slug, status },
  });
  return c.json({ ok: true, id, slug, status }, 201);
});

app.post('/api/admin/articles/:id/status', async (c) => {
  const user = c.get('user')!;
  if (!hasPermission(user.role_name, 'articles:publish')) {
    return c.json({ error: 'Publish permission required' }, 403);
  }
  const id = c.req.param('id');
  const { workflow_status } = await c.req.json<{ workflow_status: string }>();
  const pubAt = workflow_status === 'published' ? new Date().toISOString() : null;
  await c.env.DB.prepare(
    `UPDATE articles SET workflow_status = ?, published_at = COALESCE(published_at, ?), updated_at = datetime('now') WHERE id = ?`
  )
    .bind(workflow_status, pubAt, id)
    .run();

  await logAuditAction(c.env.DB, {
    actorUserId: user.id,
    action: 'article_status_changed',
    entityType: 'article',
    entityId: id,
    details: { workflow_status },
  });
  return c.json({ ok: true });
});

app.patch('/api/admin/sources/:id', async (c) => {
  const user = c.get('user')!;
  if (!hasPermission(user.role_name, 'sources:manage')) {
    return c.json({ error: 'Source management permission required' }, 403);
  }
  const id = c.req.param('id');
  const { is_active } = await c.req.json<{ is_active: number }>();
  await c.env.DB.prepare("UPDATE news_sources SET is_active = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(is_active ? 1 : 0, id)
    .run();
  await logAuditAction(c.env.DB, {
    actorUserId: user.id,
    action: 'source_toggled',
    entityType: 'news_source',
    entityId: id,
    details: { is_active },
  });
  return c.json({ ok: true });
});

app.post('/api/admin/automation/trigger', async (c) => {
  const user = c.get('user')!;
  if (!hasPermission(user.role_name, 'automation:manage')) {
    return c.json({ error: 'Automation permission required' }, 403);
  }
  const summary = await runHalfHourlyNewsPipeline(c.env, 'manual');
  await logAuditAction(c.env.DB, {
    actorUserId: user.id,
    action: 'automation_manual_trigger',
    entityType: 'automation_job',
    entityId: summary.jobId,
    details: summary as unknown as Record<string, unknown>,
  });
  return c.json(summary);
});


// ============================================================================
// Complete Secondary Public Routes: Ebook Reader, Novel Chapters, Topics, Authors, Sources
// ============================================================================
app.get('/ebooks/:slug', async (c) => {
  const slug = c.req.param('slug');
  const [categories, ebook] = await Promise.all([
    getActiveCategories(c.env.DB),
    c.env.DB.prepare("SELECT * FROM ebooks WHERE slug = ? AND status = 'published' LIMIT 1").bind(slug).first<any>(),
  ]);
  if (!ebook) return c.notFound();
  return c.html(
    renderLayout({
      title: `${ebook.title} — Ebook | ${BRAND.name}`,
      description: ebook.description,
      canonicalPath: `/ebooks/${slug}`,
      categories,
      bodyHtml: renderEbookReaderBody(ebook, Boolean(c.env.MEDIA)),
    })
  );
});

app.get('/novels/:slug/:chapter{chapter-[0-9]+}', async (c) => {
  const slug = c.req.param('slug');
  const num = Number(c.req.param('chapter').slice('chapter-'.length));
  if (Number.isNaN(num) || num < 1) return c.notFound();
  const [categories, novel] = await Promise.all([
    getActiveCategories(c.env.DB),
    c.env.DB.prepare("SELECT * FROM novels WHERE slug = ? AND status IN ('published', 'completed') LIMIT 1").bind(slug).first<any>(),
  ]);
  if (!novel) return c.notFound();
  const chapters = await getNovelChapters(c.env.DB, novel.id);
  const idx = chapters.findIndex((ch) => ch.chapter_number === num);
  if (idx === -1) return c.notFound();
  const chapter = chapters[idx]!;
  return c.html(
    renderLayout({
      title: `${novel.title} — Chapter ${chapter.chapter_number}: ${chapter.title} | ${BRAND.name}`,
      description: `Read Chapter ${chapter.chapter_number} of ${novel.title} on ${BRAND.name}.`,
      canonicalPath: `/novels/${slug}/chapter-${num}`,
      categories,
      bodyHtml: renderNovelChapterBody({
        novel,
        chapter,
        prevChapter: idx > 0 ? chapters[idx - 1]!.chapter_number : null,
        nextChapter: idx < chapters.length - 1 ? chapters[idx + 1]!.chapter_number : null,
      }),
    })
  );
});

app.get('/topic/:slug', async (c) => {
  const slug = c.req.param('slug');
  const lang = (c.req.query('lang') === 'hi' ? 'hi' : 'en') as SupportedLanguage;
  const [categories, articles] = await Promise.all([
    getActiveCategories(c.env.DB),
    getArticlesByTagSlug(c.env.DB, slug, 24, lang),
  ]);
  return c.html(
    renderLayout({
      title: `Topic: ${slug.replace(/-/g, ' ')} — ${BRAND.name}`,
      description: `Verified news and explainers tagged ${slug.replace(/-/g, ' ')} on ${BRAND.name}.`,
      canonicalPath: `/topic/${slug}`,
      language: lang,
      noindex: articles.length === 0,
      categories,
      bodyHtml: renderListingPageBody({ title: `Topic: #${slug.replace(/-/g, ' ')}`, articles, lang }),
    })
  );
});

app.get('/author/:slug', async (c) => {
  const slug = c.req.param('slug');
  const [categories, author] = await Promise.all([
    getActiveCategories(c.env.DB),
    getAuthorBySlug(c.env.DB, slug),
  ]);
  if (!author) return c.notFound();
  const articles = await getArticlesByAuthorId(c.env.DB, author.id, 24);
  return c.html(
    renderLayout({
      title: `${author.name} — Author Profile | ${BRAND.name}`,
      description: author.bio || `Articles by ${author.name} on ${BRAND.name}.`,
      canonicalPath: `/author/${slug}`,
      categories,
      bodyHtml: `<section class="callout" style="margin-top:24px;">
        <h1 style="font-family:var(--font-serif);margin:0 0 4px;">${escapeHtml(author.name || '')}</h1>
        <div style="font-size:13px;color:var(--text-muted);margin-bottom:8px;">${escapeHtml(author.role_title || '')}${author.is_ai_assisted_desk ? ' &middot; AI-Assisted Editorial Desk' : ''}</div>
        <p style="margin:0;">${escapeHtml(author.bio || '')}</p>
      </section>` + renderListingPageBody({ title: `Published by ${escapeHtml(author.name || '')}`, articles }),
    })
  );
});

app.get('/sources', async (c) => {
  const [categories, sources] = await Promise.all([
    getActiveCategories(c.env.DB),
    getActiveNewsSources(c.env.DB),
  ]);
  return c.html(
    renderLayout({
      title: `News Sources & Attribution Registry — ${BRAND.name}`,
      description: 'Official public institutions and permitted feeds verified by T4G News.',
      canonicalPath: '/sources',
      categories,
      bodyHtml: renderSourcesRegistryBody(sources),
    })
  );
});

// ============================================================================
// Google OAuth 2.0 (Activates when GOOGLE_OAUTH_CLIENT_ID & SECRET are configured)
// ============================================================================
app.get('/api/auth/google', (c) => {
  if (!c.env.GOOGLE_OAUTH_CLIENT_ID) {
    return c.json({ error: 'Google OAuth is not configured yet. Set GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET.' }, 501);
  }
  const state = randomTokenHex(16);
  setCookie(c, 't4g_oauth_state', state, { httpOnly: true, secure: true, sameSite: 'Lax', path: '/', maxAge: 600 });
  const redirectUri = `${c.env.SITE_URL || BRAND.siteUrl}/api/auth/google/callback`;
  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', c.env.GOOGLE_OAUTH_CLIENT_ID);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  return c.redirect(authUrl.toString());
});

app.get('/api/auth/google/callback', async (c) => {
  const code = c.req.query('code');
  const state = c.req.query('state');
  const expectedState = getCookie(c, 't4g_oauth_state');
  if (!code || !state || state !== expectedState || !c.env.GOOGLE_OAUTH_CLIENT_ID || !c.env.GOOGLE_OAUTH_CLIENT_SECRET) {
    return c.text('Invalid OAuth state or configuration', 400);
  }
  const redirectUri = `${c.env.SITE_URL || BRAND.siteUrl}/api/auth/google/callback`;
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: c.env.GOOGLE_OAUTH_CLIENT_ID,
      client_secret: c.env.GOOGLE_OAUTH_CLIENT_SECRET,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });
  if (!tokenRes.ok) return c.text('OAuth token exchange failed', 400);
  const tokenData = (await tokenRes.json()) as { access_token?: string };
  const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  if (!profileRes.ok) return c.text('Failed to load Google profile', 400);
  const profile = (await profileRes.json()) as { sub: string; email: string; email_verified?: boolean; name?: string; picture?: string };
  if (profile.email_verified !== true || !profile.email || !profile.sub) return c.text('Verified Google email required', 403);

  let user = await c.env.DB.prepare('SELECT id FROM users WHERE google_sub = ? OR email = ? LIMIT 1')
    .bind(profile.sub, profile.email.toLowerCase())
    .first<{ id: string }>();

  if (!user) {
    const id = `usr_${randomTokenHex(8)}`;
    const roleId = c.env.ADMIN_BOOTSTRAP_EMAIL && profile.email.toLowerCase() === c.env.ADMIN_BOOTSTRAP_EMAIL.toLowerCase() ? 1 : 5;
    await c.env.DB.prepare(
      `INSERT INTO users (id, email, google_sub, display_name, avatar_url, role_id) VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(id, profile.email.toLowerCase(), profile.sub, profile.name || profile.email.split('@')[0], profile.picture || null, roleId)
      .run();
    user = { id };
  }

  const rawToken = randomTokenHex(32);
  await c.env.DB.prepare(
    `INSERT INTO user_sessions (id, user_id, token_hash, csrf_token, expires_at)
     VALUES (?, ?, ?, ?, datetime('now', '+7 days'))`
  )
    .bind(`ses_${randomTokenHex(8)}`, user.id, await sha256Hex(rawToken), randomTokenHex(16))
    .run();

  setCookie(c, 't4g_session', rawToken, { httpOnly: true, secure: true, sameSite: 'Lax', path: '/', maxAge: 7 * 86400 });
  deleteCookie(c, 't4g_oauth_state', { path: '/' });
  return c.redirect('/account');
});

app.delete('/api/user/delete', async (c) => {
  const user = c.get('user');
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  await c.env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id).run();
  deleteCookie(c, 't4g_session', { path: '/' });
  return c.json({ ok: true, message: 'Account and associated personal data permanently deleted.' });
});

// ============================================================================
// Cloudflare R2 Media / Ebook Upload & Delivery + Admin Add-Source API
// ============================================================================
const ALLOWED_UPLOAD_MIMES = new Set([
  'image/webp', 'image/png', 'image/jpeg', 'application/pdf', 'application/epub+zip',
]);

app.post('/api/admin/media/upload', async (c) => {
  const user = c.get('user')!;
  if (!hasPermission(user.role_name, 'articles:create')) {
    return c.json({ error: 'Upload permission required' }, 403);
  }
  if (!c.env.MEDIA) return c.json({ error: 'Media uploads are disabled' }, 503);
  const form = await c.req.formData();
  const file = form.get('file');
  if (!file || typeof file === 'string') {
    return c.json({ error: 'File is required' }, 400);
  }
  if (!ALLOWED_UPLOAD_MIMES.has(file.type)) {
    return c.json({ error: `Unsupported MIME type: ${file.type}` }, 400);
  }
  if (file.size > 15 * 1024 * 1024) {
    return c.json({ error: 'File exceeds 15MB limit' }, 413);
  }
  const ext = file.name.split('.').pop()?.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'bin';
  const r2Key = `uploads/${new Date().toISOString().slice(0, 7)}/${randomTokenHex(8)}.${ext}`;
  await c.env.MEDIA.put(r2Key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type },
  });
  const publicUrl = `/api/media/${encodeURIComponent(r2Key)}`;
  await c.env.DB.prepare(
    `INSERT INTO media_assets (id, r2_key, public_url, mime_type, size_bytes, uploaded_by)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(`med_${randomTokenHex(6)}`, r2Key, publicUrl, file.type, file.size, user.id)
    .run();

  return c.json({ ok: true, r2_key: r2Key, public_url: publicUrl }, 201);
});

app.get('/api/media/:key{.+}', async (c) => {
  if (!c.env.MEDIA) return c.notFound();
  const key = c.req.param('key');
  if (key.includes('..')) return c.text('Invalid key', 400);
  const obj = await c.env.MEDIA.get(key);
  if (!obj) return c.notFound();
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  headers.set('X-Content-Type-Options', 'nosniff');
  return new Response(obj.body, { headers });
});

app.post('/api/admin/sources', async (c) => {
  const user = c.get('user')!;
  if (!hasPermission(user.role_name, 'sources:manage')) {
    return c.json({ error: 'Source management permission required' }, 403);
  }
  const body = await c.req.json<Record<string, string>>();
  if (!body.name || !body.source_url || !body.feed_url || !body.license_notes) {
    return c.json({ error: 'name, source_url, feed_url, and license_notes are required' }, 400);
  }
  if (!validateOutboundUrl(body.source_url).valid) return c.json({ error: 'Invalid source URL' }, 400);
  const check = validateOutboundUrl(body.feed_url);
  if (!check.valid) return c.json({ error: `Invalid feed_url: ${check.reason}` }, 400);

  const id = `src_${randomTokenHex(6)}`;
  await c.env.DB.prepare(
    `INSERT INTO news_sources (id, name, source_url, feed_url, source_type, language, region, reliability_tier, license_notes, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'high', ?, 1)`
  )
    .bind(
      id,
      body.name.trim(),
      body.source_url.trim(),
      body.feed_url.trim(),
      body.source_type || 'rss',
      body.language || 'en',
      body.region || 'IN',
      body.license_notes.trim()
    )
    .run();

  await logAuditAction(c.env.DB, {
    actorUserId: user.id,
    action: 'source_added',
    entityType: 'news_source',
    entityId: id,
    details: { name: body.name, feed_url: body.feed_url },
  });
  return c.json({ ok: true, id }, 201);
});

app.get('/api/macro/india', async (c) => {
  const indicators = await getMacroIndicators(c.env.DB);
  return c.json({ indicators });
});
