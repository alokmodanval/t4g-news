import { BRAND, escapeXml, formatIsoDate, safeJsonParse } from '@t4g/shared';
import type { ArticleRecord, CategoryRecord, EbookRecord, NovelRecord } from '@t4g/shared';

export function buildOrganizationJsonLd(siteUrl: string = BRAND.siteUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsMediaOrganization',
    name: BRAND.name,
    alternateName: BRAND.fullName,
    url: siteUrl,
    parentOrganization: {
      '@type': 'Organization',
      name: 'Tools4GenZ',
      url: BRAND.parentUrl,
    },
    publishingPrinciples: `${siteUrl}/editorial-policy`,
    correctionsPolicy: `${siteUrl}/corrections-policy`,
    diversityPolicy: `${siteUrl}/about`,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'editorial',
      email: BRAND.contactEmail,
      url: `${siteUrl}/contact`,
    },
  };
}

export function buildWebSiteJsonLd(siteUrl: string = BRAND.siteUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: BRAND.name,
    url: siteUrl,
    inLanguage: ['en-IN', 'hi-IN'],
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildNewsArticleJsonLd(article: ArticleRecord, siteUrl: string = BRAND.siteUrl) {
  const prefix = article.language === 'hi' ? '/hi' : '';
  const url = `${siteUrl}${prefix}/news/${article.slug}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    headline: article.headline,
    description: article.meta_description || article.summary,
    inLanguage: article.language === 'hi' ? 'hi-IN' : 'en-IN',
    datePublished: formatIsoDate(article.published_at || article.created_at),
    dateModified: formatIsoDate(article.updated_at),
    author: {
      '@type': 'Person',
      name: article.author_name || 'T4G News Editorial Desk',
      url: `${siteUrl}/author/${article.author_slug || 't4g-news-desk'}`,
    },
    publisher: {
      '@type': 'NewsMediaOrganization',
      name: BRAND.name,
      url: siteUrl,
    },
    ...(article.featured_image_url ? { image: [article.featured_image_url] } : {}),
    articleSection: article.category_name_en || 'News',
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildFaqJsonLd(faq: Array<{ question: string; answer: string }>) {
  if (!faq.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
}

export function buildSitemapIndexXml(siteUrl: string = BRAND.siteUrl): string {
  const now = new Date().toISOString();
  const paths = [
    '/news-sitemap.xml',
    '/sitemap-articles.xml',
    '/sitemap-categories.xml',
    '/sitemap-pages.xml',
    '/sitemap-ebooks.xml',
    '/sitemap-novels.xml',
  ];
  const entries = paths
    .map((p) => `  <sitemap><loc>${escapeXml(`${siteUrl}${p}`)}</loc><lastmod>${now}</lastmod></sitemap>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</sitemapindex>`;
}

export function buildGoogleNewsSitemapXml(articles: ArticleRecord[], siteUrl: string = BRAND.siteUrl): string {
  const cutoff = Date.now() - 48 * 3600 * 1000;
  const recent = articles.filter((a) => {
    const t = new Date(a.published_at || a.created_at).getTime();
    return !Number.isNaN(t) && t >= cutoff;
  });

  const urls = recent
    .map((a) => {
      const prefix = a.language === 'hi' ? '/hi' : '';
      const loc = `${siteUrl}${prefix}/news/${a.slug}`;
      return [
        '  <url>',
        `    <loc>${escapeXml(loc)}</loc>`,
        '    <news:news>',
        '      <news:publication>',
        `        <news:name>${escapeXml(BRAND.name)}</news:name>`,
        `        <news:language>${a.language}</news:language>`,
        '      </news:publication>',
        `      <news:publication_date>${formatIsoDate(a.published_at || a.created_at)}</news:publication_date>`,
        `      <news:title>${escapeXml(a.headline)}</news:title>`,
        '    </news:news>',
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${urls}\n</urlset>`;
}

export function buildUrlSetXml(entries: Array<{ loc: string; lastmod?: string; changefreq?: string; priority?: string }>): string {
  const body = entries
    .map((e) => {
      const parts = [`    <loc>${escapeXml(e.loc)}</loc>`];
      if (e.lastmod) parts.push(`    <lastmod>${escapeXml(e.lastmod)}</lastmod>`);
      if (e.changefreq) parts.push(`    <changefreq>${e.changefreq}</changefreq>`);
      if (e.priority) parts.push(`    <priority>${e.priority}</priority>`);
      return `  <url>\n${parts.join('\n')}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`;
}

export function buildRssFeedXml(params: {
  title: string;
  link: string;
  description: string;
  language: string;
  articles: ArticleRecord[];
  siteUrl?: string;
}): string {
  const siteUrl = params.siteUrl || BRAND.siteUrl;
  const items = params.articles
    .map((a) => {
      const prefix = a.language === 'hi' ? '/hi' : '';
      const url = `${siteUrl}${prefix}/news/${a.slug}`;
      const pubDate = new Date(a.published_at || a.created_at).toUTCString();
      return [
        '    <item>',
        `      <title>${escapeXml(a.headline)}</title>`,
        `      <link>${escapeXml(url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <description>${escapeXml(a.summary)}</description>`,
        `      <author>${escapeXml(BRAND.contactEmail)} (${escapeXml(a.author_name || 'T4G News Editorial Desk')})</author>`,
        a.category_name_en ? `      <category>${escapeXml(a.category_name_en)}</category>` : '',
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(params.title)}</title>`,
    `    <link>${escapeXml(params.link)}</link>`,
    `    <description>${escapeXml(params.description)}</description>`,
    `    <language>${params.language}</language>`,
    `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
    items,
    '  </channel>',
    '</rss>',
  ].join('\n');
}

export function buildRobotsTxt(siteUrl: string = BRAND.siteUrl): string {
  return [
    '# T4G News — Robots & Crawler Policy',
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /account',
    'Disallow: /search?',
    '',
    '# Search & Answer Engine Discovery (Allowed)',
    'User-agent: Googlebot',
    'Allow: /',
    'User-agent: Googlebot-News',
    'Allow: /',
    'User-agent: Bingbot',
    'Allow: /',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    '# Bulk Model-Training Scrapers (Disallowed by default; review in SEO.md)',
    'User-agent: CCBot',
    'Disallow: /',
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    `Sitemap: ${siteUrl}/news-sitemap.xml`,
  ].join('\n');
}

export function buildLlmsTxt(categories: CategoryRecord[], siteUrl: string = BRAND.siteUrl): string {
  const catLines = categories
    .slice(0, 15)
    .map((c) => `- [${c.name_en}](${siteUrl}/category/${c.slug}): ${c.description_en}`)
    .join('\n');

  return [
    `# ${BRAND.name} (${BRAND.fullName})`,
    `> ${BRAND.tagline} — Independent digital newsroom under ${BRAND.parentUrl} covering India, World, Technology, AI, Finance, Education, Space, and Gujarat in English and Hindi.`,
    '',
    '## Core Feeds & Indexes',
    `- [Live News Wire](${siteUrl}/live)`,
    `- [India States & Cities Hub](${siteUrl}/states)`,
    `- [Parliament & Bills Tracker](${siteUrl}/parliament)`,
    `- [Latest News](${siteUrl}/latest)`,
    `- [Trending News](${siteUrl}/trending)`,
    `- [Daily Briefing](${siteUrl}/briefing)`,
    `- [XML Sitemap Index](${siteUrl}/sitemap.xml)`,
    `- [Google News Sitemap](${siteUrl}/news-sitemap.xml)`,
    `- [Main RSS Feed](${siteUrl}/rss.xml)`,
    '',
    '## Primary Sections',
    catLines,
    '',
    '## Editorial Transparency',
    `- [About Us](${siteUrl}/about)`,
    `- [Editorial Policy](${siteUrl}/editorial-policy)`,
    `- [Corrections Policy](${siteUrl}/corrections-policy)`,
    `- [AI Usage Disclosure](${siteUrl}/ai-disclosure)`,
  ].join('\n');
}

export async function pingIndexNow(urls: string[], key: string | undefined, siteUrl: string = BRAND.siteUrl): Promise<boolean> {
  if (!key || urls.length === 0) return false;
  const host = new URL(siteUrl).hostname;
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      host,
      key,
      keyLocation: `${siteUrl}/${key}.txt`,
      urlList: urls.slice(0, 100),
    }),
  });
  return res.ok;
}

export function parseArticleExtras(article: ArticleRecord) {
  return {
    keyTakeaways: safeJsonParse<string[]>(article.key_takeaways, []),
    timeline: safeJsonParse<Array<{ date: string; event: string }>>(article.timeline_json, []),
    entities: safeJsonParse<string[]>(article.entities_json, []),
    faq: safeJsonParse<Array<{ question: string; answer: string }>>(article.faq_json, []),
    reviewReasons: safeJsonParse<string[]>(article.review_reasons, []),
  };
}
