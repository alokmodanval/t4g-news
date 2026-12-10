import { BRAND, escapeHtml } from '@t4g/shared';
import type { ArticleRecord, CategoryRecord, SupportedLanguage } from '@t4g/shared';
import { EDITORIAL_CSS } from './styles';

export interface LayoutOptions {
  title: string;
  description: string;
  canonicalPath: string;
  language?: SupportedLanguage;
  alternateEnPath?: string;
  alternateHiPath?: string;
  ogType?: 'website' | 'article';
  ogImage?: string | null;
  noindex?: boolean;
  jsonLd?: Array<Record<string, unknown> | null>;
  categories: CategoryRecord[];
  breakingArticles?: ArticleRecord[];
  siteUrl?: string;
  gscVerification?: string;
  cfAnalyticsToken?: string;
  bodyHtml: string;
}

export function renderLayout(opts: LayoutOptions): string {
  const siteUrl = opts.siteUrl || BRAND.siteUrl;
  const lang = opts.language || 'en';
  const canonicalUrl = `${siteUrl}${opts.canonicalPath}`;
  const ogImage = opts.ogImage || `${siteUrl}/og-default.svg`;
  const featuredCats = opts.categories.filter((c) => c.is_featured === 1).slice(0, 10);
  const langPrefix = lang === 'hi' ? '/hi' : '';

  const jsonLdTags = (opts.jsonLd ?? [])
    .filter(Boolean)
    .map((obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`)
    .join('\n');

  const breakingHtml =
    opts.breakingArticles && opts.breakingArticles.length > 0
      ? `<div class="breaking-bar" role="region" aria-label="Breaking News">
          <div class="container">
            <span class="breaking-pill">${lang === 'hi' ? 'ब्रेकिंग' : 'Breaking'}</span>
            <a href="${langPrefix}/news/${escapeHtml(opts.breakingArticles[0]!.slug)}"><strong>${escapeHtml(opts.breakingArticles[0]!.headline)}</strong></a>
          </div>
        </div>`
      : '';

  return `<!DOCTYPE html>
<html lang="${lang === 'hi' ? 'hi-IN' : 'en-IN'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(opts.title)}</title>
  <meta name="description" content="${escapeHtml(opts.description)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  ${opts.noindex ? '<meta name="robots" content="noindex, follow" />' : '<meta name="robots" content="index, follow, max-image-preview:large" />'}
  ${opts.alternateEnPath ? `<link rel="alternate" hreflang="en-IN" href="${escapeHtml(siteUrl + opts.alternateEnPath)}" />` : ''}
  ${opts.alternateHiPath ? `<link rel="alternate" hreflang="hi-IN" href="${escapeHtml(siteUrl + opts.alternateHiPath)}" />` : ''}
  ${opts.alternateEnPath ? `<link rel="alternate" hreflang="x-default" href="${escapeHtml(siteUrl + opts.alternateEnPath)}" />` : ''}
  ${opts.gscVerification ? `<meta name="google-site-verification" content="${escapeHtml(opts.gscVerification)}" />` : ''}
  <meta property="og:site_name" content="${BRAND.name}" />
  <meta property="og:type" content="${opts.ogType || 'website'}" />
  <meta property="og:title" content="${escapeHtml(opts.title)}" />
  <meta property="og:description" content="${escapeHtml(opts.description)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:image" content="${escapeHtml(ogImage)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(opts.title)}" />
  <meta name="twitter:description" content="${escapeHtml(opts.description)}" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <meta name="theme-color" content="#0b1f3a" />
  <link rel="alternate" type="application/rss+xml" title="${BRAND.name} RSS" href="${siteUrl}/rss.xml" />
  <style>${EDITORIAL_CSS}</style>
  ${jsonLdTags}
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>
  <div class="topbar">
    <div class="container topbar-inner">
      <div>${BRAND.publisher} &middot; <a href="${BRAND.parentUrl}" rel="noopener">Tools4GenZ.com</a></div>
      <div style="display:flex;gap:14px;align-items:center;">
        <a href="/briefing">${lang === 'hi' ? 'दैनिक ब्रीफिंग' : 'Daily Briefing'}</a>
        <a href="/ebooks">${lang === 'hi' ? 'ई-बुक्स' : 'Ebooks'}</a>
        <a href="/novels">${lang === 'hi' ? 'उपन्यास' : 'Novels'}</a>
        <a href="${lang === 'hi' ? '/' : '/hi'}" aria-label="Switch Language">${lang === 'hi' ? 'English' : 'हिन्दी'}</a>
      </div>
    </div>
  </div>

  <header class="site-header">
    <div class="container">
      <div class="header-main">
        <a href="${langPrefix || '/'}" class="brand">
          <span class="brand-mark">T4G<span>News</span></span>
          <span class="brand-tag">${BRAND.tagline}</span>
        </a>
        <div class="header-actions">
          <form action="/search" method="GET" style="display:flex;gap:6px;" role="search">
            <input class="input" type="search" name="q" placeholder="${lang === 'hi' ? 'खबरें खोजें...' : 'Search news...'}" aria-label="Search news" style="max-width:190px;padding:7px 10px;font-size:14px;" />
            <button class="btn" type="submit">${lang === 'hi' ? 'खोजें' : 'Search'}</button>
          </form>
          <button class="btn" type="button" id="theme-toggle" aria-label="Toggle dark mode">Theme</button>
          <a class="btn" href="/account">${lang === 'hi' ? 'खाता' : 'Account'}</a>
          <a class="btn btn-primary" href="/newsletter">${lang === 'hi' ? 'न्यूज़लेटर' : 'Newsletter'}</a>
        </div>
      </div>
      <nav class="cat-nav" aria-label="News Categories">
        <div class="cat-nav-list">
          <a href="${langPrefix || '/'}">${lang === 'hi' ? 'होम' : 'Home'}</a>
          <a href="/latest">${lang === 'hi' ? 'ताज़ा खबरें' : 'Latest'}</a>
          <a href="/trending">${lang === 'hi' ? 'ट्रेंडिंग' : 'Trending'}</a>
          ${featuredCats
            .map((c) => `<a href="/category/${escapeHtml(c.slug)}">${escapeHtml(lang === 'hi' ? c.name_hi : c.name_en)}</a>`)
            .join('')}
          <a href="/explainers">${lang === 'hi' ? 'एक्सप्लेनर्स' : 'Explainers'}</a>
          <a href="/fact-checks">${lang === 'hi' ? 'फैक्ट चेक' : 'Fact Checks'}</a>
        </div>
      </nav>
    </div>
  </header>
  ${breakingHtml}

  <main id="main-content" class="container">
    ${opts.bodyHtml}
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <h3>${BRAND.name}</h3>
          <p style="margin:0 0 10px;">${BRAND.tagline}</p>
          <p style="margin:0;font-size:13px;color:#94a3b8;">${BRAND.publisher}. Independent digital journalism and explainers for India and the world.</p>
        </div>
        <div>
          <h3>Sections</h3>
          <ul>
            <li><a href="/latest">Latest News</a></li>
            <li><a href="/trending">Trending</a></li>
            <li><a href="/briefing">Daily Briefing</a></li>
            <li><a href="/explainers">Explainers</a></li>
            <li><a href="/fact-checks">Fact Checks</a></li>
            <li><a href="/ebooks">Ebooks Library</a></li>
            <li><a href="/novels">Novels Library</a></li>
          </ul>
        </div>
        <div>
          <h3>Transparency & Editorial</h3>
          <ul>
            <li><a href="/about">About Us</a></li>
            <li><a href="/editorial-policy">Editorial Policy</a></li>
            <li><a href="/corrections-policy">Corrections Policy</a></li>
            <li><a href="/fact-checking-policy">Fact-Checking Policy</a></li>
            <li><a href="/ai-disclosure">AI Usage Disclosure</a></li>
            <li><a href="/sources">News Sources</a></li>
          </ul>
        </div>
        <div>
          <h3>Legal & Tools4GenZ</h3>
          <ul>
            <li><a href="/privacy-policy">Privacy Policy</a></li>
            <li><a href="/terms">Terms & Conditions</a></li>
            <li><a href="/copyright-policy">Copyright Policy</a></li>
            <li><a href="/content-removal">Content Removal</a></li>
            <li><a href="/grievance">Grievance Officer</a></li>
            <li><a href="/contact">Contact Us</a></li>
            <li><a href="${BRAND.parentUrl}" rel="noopener">Tools4GenZ.com</a></li>
          </ul>
        </div>
      </div>
      <div style="border-top:1px solid rgba(255,255,255,0.12);margin-top:28px;padding-top:18px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;font-size:13px;color:#94a3b8;">
        <span>&copy; ${new Date().getUTCFullYear()} ${BRAND.name}. All rights reserved.</span>
        <span><a href="/rss.xml">RSS</a> &middot; <a href="/sitemap.xml">Sitemap</a> &middot; <a href="/admin">Newsroom Admin</a></span>
      </div>
    </div>
  </footer>

  <script>
    (function(){
      const saved = localStorage.getItem('t4g_theme');
      if (saved) document.documentElement.setAttribute('data-theme', saved);
      const btn = document.getElementById('theme-toggle');
      if (btn) {
        btn.addEventListener('click', function(){
          const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
          document.documentElement.setAttribute('data-theme', cur);
          localStorage.setItem('t4g_theme', cur);
        });
      }
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(function(){});
      }
    })();
  </script>
  ${opts.cfAnalyticsToken ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${escapeHtml(opts.cfAnalyticsToken)}"}'></script>` : ''}
</body>
</html>`;
}
