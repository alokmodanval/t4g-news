import { describe, it, expect } from 'vitest';
import { validateOutboundUrl, sanitizeHtml, hashPassword, verifyPassword, hasPermission } from '@t4g/security';
import { evaluateEditorialGate, calculateTrendingScore, canTransition } from '@t4g/editorial';
import { CompositeAIProvider, validateStructuredNewsOutput } from '@t4g/ai';
import type { AIProvider } from '@t4g/ai';
import { normalizeCanonicalUrl, parseFeedPayload, titleTokenSimilarity, isNonNewsEvergreenUrl } from '@t4g/news-ingestion';
import { selectDiverseQueueItems, selectCategoryStarvedQueue, detectStateAndCity, detectParliamentHouse } from '@t4g/automation';
import { buildGoogleNewsSitemapXml, buildRobotsTxt, buildRssFeedXml } from '@t4g/seo';
import { formatArticleTypeLabel } from '@t4g/shared';
import {
  renderAdminDashboardBody,
  renderLayout,
  renderLiveWireBody,
  renderMacroPulseBar,
  renderNotificationsCenterBody,
  renderParliamentPageBody,
  renderSavedAndPreferencesBody,
  renderSportsHubBody,
  renderStatesDirectoryBody,
} from '@t4g/ui';

describe('Security & SSRF Guard', () => {
  it('blocks localhost, private IPs, and cloud metadata endpoints', () => {
    expect(validateOutboundUrl('http://localhost:8787/admin').valid).toBe(false);
    expect(validateOutboundUrl('http://127.0.0.1/secret').valid).toBe(false);
    expect(validateOutboundUrl('http://169.254.169.254/latest/meta-data/').valid).toBe(false);
    expect(validateOutboundUrl('http://10.0.0.5/internal').valid).toBe(false);
    expect(validateOutboundUrl('file:///etc/passwd').valid).toBe(false);
    expect(validateOutboundUrl('https://pib.gov.in/RssMain.aspx?ModId=6').valid).toBe(true);
  });

  it('sanitizes XSS script tags and inline event handlers', () => {
    const dirty = '<p>Hello</p><script>alert(1)</script><img src=x onerror="alert(2)">';
    const clean = sanitizeHtml(dirty);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('onerror');
    expect(clean).toContain('<p>Hello</p>');
  });

  it('hashes and verifies passwords with Web Crypto PBKDF2', async () => {
    const password = crypto.randomUUID();
    const { hash, salt } = await hashPassword(password);
    expect(await verifyPassword(password, hash, salt)).toBe(true);
    expect(await verifyPassword('WrongPassword', hash, salt)).toBe(false);
  });

  it('enforces RBAC permissions', () => {
    expect(hasPermission('admin', 'automation:manage')).toBe(true);
    expect(hasPermission('editor', 'articles:publish')).toBe(true);
    expect(hasPermission('reader', 'articles:publish')).toBe(false);
  });
});

describe('Editorial Quality & Safety Gate', () => {
  it('routes sensitive topics to pending_review instead of auto-publishing', () => {
    const res = evaluateEditorialGate({
      headline: 'Bribery allegation raised during state election campaign',
      summary: 'Summary of political allegation.',
      bodyText: '<p>' + 'word '.repeat(100) + '</p>',
      sourceRequiresManualReview: false,
      sourceReliabilityTier: 'high',
      clusterSourceCount: 1,
    });
    expect(res.decision).toBe('pending_review');
    expect(res.reasons.length).toBeGreaterThan(0);
  });

  it('rejects thin articles under minimum word threshold', () => {
    const res = evaluateEditorialGate({
      headline: 'Short headline update',
      summary: 'Short summary',
      bodyText: '<p>Too short.</p>',
      sourceRequiresManualReview: false,
      sourceReliabilityTier: 'official',
      clusterSourceCount: 1,
    });
    expect(res.decision).toBe('rejected');
  });

  it('auto-publishes verified official non-sensitive explainers', () => {
    const res = evaluateEditorialGate({
      headline: 'ISRO releases technical calendar for upcoming earth observation satellite',
      summary: 'Official schedule published by ISRO for educational and climate monitoring.',
      bodyText: '<p>' + 'verified official space mission details '.repeat(30) + '</p>',
      sourceRequiresManualReview: false,
      sourceReliabilityTier: 'official',
      clusterSourceCount: 2,
    });
    expect(res.decision).toBe('published');
    expect(res.verificationStatus).toBe('verified_primary');
  });

  it('publishes verified high-tier reporting even with cautious AI notes when no sensitive pattern matches', () => {
    const res = evaluateEditorialGate({
      headline: 'High Court cancels gift deed over senior citizen care',
      summary: 'Official court ruling upholding maintenance rights.',
      bodyText: '<p>' + 'verified court judgment details for public awareness '.repeat(15) + '</p>',
      sourceRequiresManualReview: false,
      sourceReliabilityTier: 'high',
      clusterSourceCount: 1,
      aiSuggestedReviewReasons: ['Legal dispute involving family property'],
    });
    expect(res.decision).toBe('published');
  });

  it('computes time-decayed trending score and validates workflow transitions', () => {
    const recent = calculateTrendingScore({ views: 100, publishedAtIso: new Date().toISOString() });
    const older = calculateTrendingScore({ views: 100, publishedAtIso: new Date(Date.now() - 48 * 3600000).toISOString() });
    expect(recent).toBeGreaterThan(older);
    expect(canTransition('pending_review', 'published')).toBe(true);
    expect(canTransition('discovered', 'published')).toBe(false);
  });
});

describe('Gemini AI Output Schema Validation', () => {
  it('validates structured Gemini JSON output and sanitizes HTML', () => {
    const valid = validateStructuredNewsOutput(
      {
        headline: 'RBI announces new digital payments framework for Indian fintechs',
        subheading: 'Key regulatory changes for payment aggregators',
        summary: 'The Reserve Bank of India published updated guidelines covering digital payment security and settlement timelines.',
        keyTakeaways: ['Updated KYC norms', 'Faster settlement rules'],
        bodyHtml: '<p>' + 'Official regulatory explainer text for readers in India. '.repeat(6) + '</p><script>bad()</script>',
        categorySlug: 'finance',
        tags: ['RBI', 'Fintech'],
        articleType: 'explainer',
      },
      ['india', 'finance', 'technology']
    );
    expect(valid.categorySlug).toBe('finance');
    expect(valid.bodyHtml).not.toContain('<script>');
    expect(valid.slug).toContain('rbi-announces');
  });
});

describe('News Ingestion & SEO', () => {
  it('normalizes tracking query parameters and parses RSS XML', async () => {
    expect(normalizeCanonicalUrl('https://example.com/news?utm_source=x&id=1')).toBe('https://example.com/news?id=1');
    const rss = `<rss><channel><item><title>ISRO Solar Update</title><link>https://www.isro.gov.in/update-1</link><description>Official announcement from ISRO.</description><pubDate>Thu, 10 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>`;
    const items = await parseFeedPayload(rss, 'rss');
    expect(items.length).toBe(1);
    expect(items[0]?.title).toBe('ISRO Solar Update');
    expect(titleTokenSimilarity('ISRO launches solar probe', 'ISRO launches new solar probe')).toBeGreaterThan(0.6);
  });

  it('generates valid robots.txt, Google News sitemap (48h window), and RSS feed', () => {
    const robots = buildRobotsTxt('https://t4gnews.tools4genz.com');
    expect(robots).toContain('Sitemap: https://t4gnews.tools4genz.com/sitemap.xml');
    expect(robots).toContain('Disallow: /admin');

    const newsMap = buildGoogleNewsSitemapXml([], 'https://t4gnews.tools4genz.com');
    expect(newsMap).toContain('xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"');

    const feed = buildRssFeedXml({
      title: 'T4G News',
      link: 'https://t4gnews.tools4genz.com',
      description: 'Test feed',
      language: 'en-IN',
      articles: [],
    });
    expect(feed).toContain('<rss version="2.0"');
  });
});

describe('Multi-Provider AI Failover (Gemini -> Groq)', () => {
  it('automatically fails over to secondary provider when primary fails', async () => {
    const failingPrimary: AIProvider = {
      providerName: 'gemini',
      async generateJson() {
        throw new Error('Simulated 429 quota exceeded');
      },
    };
    const healthyFallback: AIProvider = {
      providerName: 'groq',
      async generateJson<T>() {
        return {
          data: { ok: true } as T,
          meta: { provider: 'groq', model: 'llama-3.3-70b-versatile', promptTokens: 10, completionTokens: 5, totalTokens: 15, latencyMs: 120 },
        };
      },
    };
    const composite = new CompositeAIProvider([failingPrimary, healthyFallback]);
    const res = await composite.generateJson<{ ok: boolean }>({ systemPrompt: 's', userPrompt: 'u' });
    expect(res.data.ok).toBe(true);
    expect(res.meta.provider).toBe('groq');
  });
});

describe('30-Min Automation Diversity, Image Extraction & Mobile UI QA', () => {
  it('extracts images from enclosure (any attribute order) and description img tags', async () => {
    const rss = `<rss><channel>
      <item>
        <title>India Space Update</title>
        <link>https://www.isro.gov.in/news-1</link>
        <enclosure url="https://cdn.example.com/photo1.jpg" type="image/jpeg" />
        <description>Launch details</description>
      </item>
      <item>
        <title>India Tech Update</title>
        <link>https://www.example.in/news-2</link>
        <description><![CDATA[<p><img src="https://cdn.example.com/photo2.png" alt="pic">Tech report</p>]]></description>
      </item>
    </channel></rss>`;
    const items = await parseFeedPayload(rss, 'rss');
    expect(items[0]?.imageUrl).toBe('https://cdn.example.com/photo1.jpg');
    expect(items[1]?.imageUrl).toBe('https://cdn.example.com/photo2.png');

    const bingRss = `<rss xmlns:News="http://www.bing.com/news"><channel><item>
      <title>India EV Growth</title>
      <link>http://www.bing.com/news/apiclick.aspx?ref=FexRss&amp;url=https%3a%2f%2fwww.livemint.com%2fauto%2fev-update</link>
      <description>EV sales rise.</description>
      <News:Source>Mint</News:Source>
      <News:Image>http://www.bing.com/th?id=ONUT.abc&amp;pid=News</News:Image>
    </item></channel></rss>`;
    const bingItems = await parseFeedPayload(bingRss, 'rss');
    expect(bingItems[0]?.canonicalUrl).toBe('https://www.livemint.com/auto/ev-update');
    expect(bingItems[0]?.imageUrl).toBe('https://www.bing.com/th?id=ONUT.abc&pid=News');
    expect(bingItems[0]?.publisherName).toBe('Mint');
  });

  it('filters evergreen NASA learning-resources URLs and selects diverse round-robin queue items', () => {
    expect(isNonNewsEvergreenUrl('https://www.nasa.gov/learning-resources/beginners-guide-to-aerodynamics/')).toBe(true);
    expect(isNonNewsEvergreenUrl('https://www.nasa.gov/news-release/artemis-update/')).toBe(false);

    const queue = [
      { id: '1', source_id: 'nasa' },
      { id: '2', source_id: 'nasa' },
      { id: '3', source_id: 'nasa' },
      { id: '4', source_id: 'pib' },
      { id: '5', source_id: 'rbi' },
      { id: '6', source_id: 'google-ai' },
    ];
    const picked = selectDiverseQueueItems(queue, 4);
    expect(picked.map((x) => x.source_id)).toEqual(['nasa', 'pib', 'rbi', 'google-ai']);
  });

  it('renders accessible dark-mode macro bar, mobile drawer, bottom nav, and auth-gated admin', () => {
    const macroHtml = renderMacroPulseBar([
      {
        indicator_key: 'india_gdp_growth',
        country_code: 'IND',
        label_en: 'India GDP Growth',
        label_hi: 'भारत GDP',
        value_text: '7.6%',
        data_year: '2025',
        source_name: 'World Bank',
        source_url: 'https://data.worldbank.org',
        updated_at: '2026-12-13',
      },
    ]);
    expect(macroHtml).toContain('class="macro-value"');
    expect(macroHtml).not.toContain('color:var(--navy)');

    const layout = renderLayout({
      title: 'Test',
      description: 'Test',
      canonicalPath: '/hi',
      language: 'hi',
      categories: [],
      bodyHtml: renderLiveWireBody({ articles: [], categories: [], lang: 'hi' }) + renderSavedAndPreferencesBody({ categories: [], lang: 'hi' }),
    });
    expect(layout).toContain('id="mobile-drawer"');
    expect(layout).toContain('class="mobile-bottom-nav"');
    expect(layout).toContain('थीम');

    const admin = renderAdminDashboardBody(false);
    expect(admin).toContain('/api/auth/me');
    expect(admin).toContain('id="admin-toolbar" style="display:none;');
    expect(formatArticleTypeLabel('fact_check', 'en')).toBe('Fact Check');
  });
});

describe('States, Cities, Parliament & Category Starvation Priority', () => {
  it('prioritizes empty categories first in selectCategoryStarvedQueue', () => {
    const items = [
      { id: 's1', source_id: 'src-science', default_category_slug: 'science' },
      { id: 's2', source_id: 'src-science', default_category_slug: 'science' },
      { id: 'g1', source_id: 'src-gaming', default_category_slug: 'gaming' },
      { id: 'a1', source_id: 'src-auto', default_category_slug: 'automobile' },
    ];
    const picked = selectCategoryStarvedQueue(items, { science: 55, gaming: 0, automobile: 0 }, 2);
    expect(picked.map((x) => x.default_category_slug).sort()).toEqual(['automobile', 'gaming']);
  });

  it('detects Indian state, city, and Parliament house from headlines', () => {
    const states = [
      {
        id: 1,
        slug: 'gujarat',
        name_en: 'Gujarat',
        name_hi: 'गुजरात',
        state_type: 'state' as const,
        region: 'West',
        capital_en: 'Gandhinagar',
        capital_hi: 'गांधीनगर',
        display_order: 1,
        is_active: 1,
        cities: [{ id: 1, state_id: 1, slug: 'surat', name_en: 'Surat', name_hi: 'सूरत', is_capital: 0, is_active: 1 }],
      },
    ];
    expect(detectStateAndCity('Surat launches new metro phase in Gujarat', states)).toEqual({
      stateSlug: 'gujarat',
      citySlug: 'surat',
    });
    expect(detectParliamentHouse('Lok Sabha passes Banking Laws Amendment Bill')).toBe('lok_sabha');
    expect(detectParliamentHouse('Rajya Sabha debates Digital Competition Bill')).toBe('rajya_sabha');

    const statesHtml = renderStatesDirectoryBody({ states, lang: 'hi' });
    expect(statesHtml).toContain('/hi/state/gujarat/surat');
    const parlHtml = renderParliamentPageBody({ articles: [], bills: [], liveItems: [], lang: 'hi' });
    expect(parlHtml).toContain('लोकसभा');
    expect(parlHtml).toContain('राज्यसभा');
  });
});

describe('Sports Hub & News Notifications Center', () => {
  it('renders Sports Hub tabs, live wire cards, and Hindi/English routes', () => {
    const sportsHtml = renderSportsHubBody({
      articles: [],
      liveItems: [
        {
          title: 'India clinches thrilling T20 series win in Mumbai',
          summary: 'India won the final T20 international in Mumbai with strong bowling.',
          url: 'https://www.thehindu.com/sport/cricket/sample',
          publishedAt: new Date().toISOString(),
          sourceName: 'The Hindu',
        },
      ],
      activeSport: 'cricket',
      lang: 'hi',
    });
    expect(sportsHtml).toContain('/hi/sports?sport=cricket');
    expect(sportsHtml).toContain('India clinches thrilling T20 series win in Mumbai');
    expect(sportsHtml).toContain('लाइव खेल समाचार वायर');
  });

  it('renders Notification Bell in layout and Notifications Center opt-in UI', () => {
    const layoutHtml = renderLayout({
      title: 'Test',
      description: 'Test',
      canonicalPath: '/',
      language: 'en',
      categories: [],
      bodyHtml: renderNotificationsCenterBody({
        notifications: [
          {
            id: 'notif-1',
            title: 'Breaking: Cabinet approves new rail corridor',
            body: 'Key infrastructure corridor cleared today.',
            target_url: '/news/cabinet-rail-corridor',
            language: 'en',
            category_slug: 'national',
            is_breaking: 1,
            is_read: 0,
            created_at: new Date().toISOString(),
          },
        ],
        categories: [],
        lang: 'en',
      }),
    });
    expect(layoutHtml).toContain('id="notif-bell-btn-mob"');
    expect(layoutHtml).toContain('id="notif-bell-btn-desk"');
    expect(layoutHtml).toContain('id="notif-panel"');
    expect(layoutHtml).toContain('t4gEnableNotifications');
    expect(layoutHtml).toContain('t4gShowSystemNotification');
    expect(layoutHtml).toContain('id="notif-page-enable-btn"');
    expect(layoutHtml).toContain('Breaking: Cabinet approves new rail corridor');
  });
});
