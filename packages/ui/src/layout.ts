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
  switchLangUrl?: string;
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
  const featuredCats = opts.categories.filter((c) => c.is_featured === 1);
  const primaryCats = featuredCats.slice(0, 5);
  const extraCats = opts.categories.filter((c) => !primaryCats.some((p) => p.id === c.id));
  const langPrefix = lang === 'hi' ? '/hi' : '';
  const switchUrl = opts.switchLangUrl || (lang === 'hi' ? '/' : '/hi');
  const switchLabel = lang === 'hi' ? 'EN' : 'हिन्दी';
  const switchFullLabel = lang === 'hi' ? 'English' : 'हिन्दी';

  const jsonLdTags = (opts.jsonLd ?? [])
    .filter(Boolean)
    .map((obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`)
    .join('\n');

  const breakingItems = opts.breakingArticles ?? [];
  const breakingHtml =
    breakingItems.length > 0
      ? `<div class="breaking-bar" role="region" aria-label="Breaking News">
          <div class="container breaking-inner">
            <div class="breaking-main">
              <span class="breaking-pill"><span class="live-dot"></span> ${lang === 'hi' ? 'ब्रेकिंग' : 'Breaking'}</span>
              <a id="breaking-link" class="breaking-text" href="${breakingItems[0]!.language === 'hi' ? '/hi' : ''}/news/${escapeHtml(
                breakingItems[0]!.slug
              )}">${escapeHtml(breakingItems[0]!.headline)}</a>
            </div>
            <a href="${langPrefix}/live" style="font-size:12px;font-weight:700;white-space:nowrap;text-decoration:underline;">${
              lang === 'hi' ? 'लाइव वायर →' : 'Live Wire →'
            }</a>
          </div>
          ${
            breakingItems.length > 1
              ? `<script>
                  (function(){
                    const items = ${JSON.stringify(
                      breakingItems.map((b) => ({
                        href: `${b.language === 'hi' ? '/hi' : ''}/news/${b.slug}`,
                        title: b.headline,
                      }))
                    ).replace(/</g, '\\u003c')};
                    let idx = 0;
                    setInterval(function(){
                      idx = (idx + 1) % items.length;
                      const el = document.getElementById('breaking-link');
                      if (el) { el.href = items[idx].href; el.textContent = items[idx].title; }
                    }, 5000);
                  })();
                </script>`
              : ''
          }
        </div>`
      : '';

  return `<!DOCTYPE html>
<html lang="${lang === 'hi' ? 'hi-IN' : 'en-IN'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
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
  <link rel="alternate" type="application/rss+xml" title="${BRAND.name} RSS" href="${siteUrl}${langPrefix}/rss.xml" />
  <style>${EDITORIAL_CSS}</style>
  ${jsonLdTags}
</head>
<body>
  <a class="skip-link" href="#main-content">${lang === 'hi' ? 'मुख्य सामग्री पर जाएं' : 'Skip to main content'}</a>

  <div class="topbar">
    <div class="container topbar-inner">
      <div>${lang === 'hi' ? 'T4G न्यूज़ — Tools4GenZ की पहल' : BRAND.publisher} &middot; <a href="${BRAND.parentUrl}" rel="noopener">Tools4GenZ.com</a></div>
      <div style="display:flex;gap:14px;align-items:center;">
        <a href="${langPrefix}/live"><span class="live-dot" style="color:#ef4444;margin-right:4px;"></span>${lang === 'hi' ? 'लाइव वायर' : 'Live Wire'}</a>
        <a href="${langPrefix}/briefing">${lang === 'hi' ? 'दैनिक ब्रीफिंग' : 'Daily Briefing'}</a>
        <a href="/ebooks">${lang === 'hi' ? 'ई-बुक्स' : 'Ebooks'}</a>
        <a href="/novels">${lang === 'hi' ? 'उपन्यास' : 'Novels'}</a>
        <a href="${escapeHtml(switchUrl)}" aria-label="Switch Language" style="font-weight:700;color:#fff;">${switchFullLabel}</a>
      </div>
    </div>
  </div>

  <header class="site-header">
    <div class="container">
      <div class="header-main">
        <div class="header-left">
          <button class="icon-btn" type="button" id="menu-open-btn" aria-label="Open navigation menu" aria-expanded="false" aria-controls="mobile-drawer">&#9776;</button>
          <a href="${langPrefix || '/'}" class="brand">
            <span class="brand-mark">T4G<span>News</span></span>
            <span class="brand-tag">${lang === 'hi' ? 'सटीक समाचार। हमेशा आगे।' : BRAND.tagline}</span>
          </a>
        </div>

        <div class="header-actions-mobile">
          <button class="icon-btn" type="button" id="notif-bell-btn-mob" aria-label="Breaking news alerts">&#128276;<span class="notif-badge" id="notif-badge-mob"></span></button>
          <button class="icon-btn" type="button" id="mob-search-toggle" aria-label="Search news">&#128269;</button>
          <button class="icon-btn" type="button" id="theme-toggle-mob" aria-label="Toggle theme">&#9790;</button>
          <a class="icon-btn" href="${escapeHtml(switchUrl)}" aria-label="Switch language">${switchLabel}</a>
        </div>

        <div class="header-actions-desktop">
          <form action="${langPrefix}/search" method="GET" style="display:flex;gap:6px;" role="search">
            <input class="input" type="search" name="q" placeholder="${lang === 'hi' ? 'खबरें खोजें...' : 'Search news...'}" aria-label="Search news" style="width:190px;padding:7px 10px;font-size:14px;" />
            <button class="btn btn-sm" type="submit">${lang === 'hi' ? 'खोजें' : 'Search'}</button>
          </form>
          <button class="icon-btn" type="button" id="notif-bell-btn-desk" aria-label="Breaking news alerts" title="${lang === 'hi' ? 'नोटिफिकेशन' : 'Notifications'}">&#128276;<span class="notif-badge" id="notif-badge-desk"></span></button>
          <button class="btn btn-sm" type="button" id="theme-toggle" aria-label="Toggle dark mode">${lang === 'hi' ? 'थीम' : 'Theme'}</button>
          <a class="btn btn-sm" href="${langPrefix}/saved">${lang === 'hi' ? 'सहेजे गए' : 'Saved'}</a>
          <a class="btn btn-sm" href="/account">${lang === 'hi' ? 'खाता' : 'Account'}</a>
          <a class="btn btn-primary btn-sm" href="/newsletter">${lang === 'hi' ? 'न्यूज़लेटर' : 'Newsletter'}</a>
        </div>
      </div>

      <div class="notif-panel" id="notif-panel" role="dialog" aria-label="Breaking News Notifications">
        <div class="notif-panel-head">
          <strong>&#128276; ${lang === 'hi' ? 'प्रमुख समाचार अलर्ट' : 'Breaking & Main Alerts'}</strong>
          <a href="${langPrefix}/notifications" class="btn btn-sm">${lang === 'hi' ? 'सभी देखें' : 'All & Settings'}</a>
        </div>
        <div style="padding:10px 14px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:8px;background:var(--bg-soft);">
          <span class="meta" id="notif-perm-status">${lang === 'hi' ? 'अलर्ट स्थिति जांची जा रही है...' : 'Checking alert status...'}</span>
          <button class="btn btn-primary btn-sm" type="button" id="notif-quick-enable">${lang === 'hi' ? 'अलर्ट ऑन करें' : 'Enable Alerts'}</button>
        </div>
        <div id="notif-panel-list" style="max-height:320px;overflow-y:auto;">
          <div style="padding:16px;font-size:13px;color:var(--text-muted);">${lang === 'hi' ? 'ताज़ा अलर्ट लोड हो रहे हैं...' : 'Loading latest alerts...'}</div>
        </div>
      </div>

      <div class="mobile-search-bar" id="mobile-search-bar">
        <form action="${langPrefix}/search" method="GET" style="display:flex;gap:8px;" role="search">
          <input class="input" id="mob-search-input" type="search" name="q" placeholder="${lang === 'hi' ? 'खबरें, विषय, एक्सप्लेनर खोजें...' : 'Search headlines, topics...'}" aria-label="Search news" style="padding:8px 12px;font-size:14px;" />
          <button class="btn btn-primary btn-sm" type="submit">${lang === 'hi' ? 'खोजें' : 'Go'}</button>
        </form>
      </div>

      <div class="mobile-pill-strip" aria-label="Quick Sections">
        <a class="nav-pill" href="${langPrefix || '/'}">${lang === 'hi' ? 'होम' : 'Home'}</a>
        <a class="nav-pill live-pill" href="${langPrefix}/live"><span class="live-dot" style="margin-right:4px;"></span>${lang === 'hi' ? 'लाइव' : 'Live'}</a>
        <a class="nav-pill" href="${langPrefix}/sports">${lang === 'hi' ? 'खेल' : 'Sports'}</a>
        <a class="nav-pill" href="${langPrefix}/states">${lang === 'hi' ? 'राज्य/शहर' : 'States'}</a>
        <a class="nav-pill" href="${langPrefix}/parliament">${lang === 'hi' ? 'संसद' : 'Parliament'}</a>
        <a class="nav-pill" href="${langPrefix}/latest">${lang === 'hi' ? 'ताज़ा' : 'Latest'}</a>
        <a class="nav-pill" href="${langPrefix}/trending">${lang === 'hi' ? 'ट्रेंडिंग' : 'Trending'}</a>
        ${primaryCats
          .map(
            (c) =>
              `<a class="nav-pill" href="${langPrefix}/category/${escapeHtml(c.slug)}">${escapeHtml(lang === 'hi' ? c.name_hi : c.name_en)}</a>`
          )
          .join('')}
      </div>

      <nav class="cat-nav" aria-label="News Categories">
        <div class="cat-nav-list">
          <div class="cat-nav-links">
            <a href="${langPrefix || '/'}">${lang === 'hi' ? 'होम' : 'Home'}</a>
            <a href="${langPrefix}/live" style="color:var(--accent);">&#9679; ${lang === 'hi' ? 'लाइव' : 'Live'}</a>
            <a href="${langPrefix}/latest">${lang === 'hi' ? 'ताज़ा खबरें' : 'Latest'}</a>
            <a href="${langPrefix}/sports">${lang === 'hi' ? 'खेल / क्रिकेट' : 'Sports Hub'}</a>
            <a href="${langPrefix}/states">${lang === 'hi' ? 'राज्य और शहर' : 'States & Cities'}</a>
            <a href="${langPrefix}/parliament">${lang === 'hi' ? 'संसद / बिल' : 'Parliament'}</a>
            ${primaryCats
              .map(
                (c) =>
                  `<a href="${langPrefix}/category/${escapeHtml(c.slug)}">${escapeHtml(lang === 'hi' ? c.name_hi : c.name_en)}</a>`
              )
              .join('')}
          </div>
          <div class="more-menu">
            <button class="btn btn-sm" type="button" id="more-cats-btn" aria-expanded="false">${lang === 'hi' ? 'सभी विषय' : 'All Sections'} &#9662;</button>
            <div class="more-dropdown" id="more-cats-dropdown">
              <a href="${langPrefix}/notifications">&#128276; ${lang === 'hi' ? 'नोटिफिकेशन अलर्ट' : 'Notifications'}</a>
              <a href="${langPrefix}/trending">${lang === 'hi' ? 'ट्रेंडिंग न्यूज़' : 'Trending'}</a>
              <a href="${langPrefix}/explainers">${lang === 'hi' ? 'एक्सप्लेनर्स' : 'Explainers'}</a>
              <a href="${langPrefix}/fact-checks">${lang === 'hi' ? 'फैक्ट चेक' : 'Fact Checks'}</a>
              <a href="${langPrefix}/briefing">${lang === 'hi' ? 'दैनिक ब्रीफिंग' : 'Daily Briefing'}</a>
              <a href="/sources">${lang === 'hi' ? 'समाचार स्रोत' : 'News Sources'}</a>
              <a href="${langPrefix}/saved">${lang === 'hi' ? 'मेरा फ़ीड / सहेजे गए' : 'My Feed & Saved'}</a>
              ${extraCats
                .map(
                  (c) =>
                    `<a href="${langPrefix}/category/${escapeHtml(c.slug)}">${escapeHtml(lang === 'hi' ? c.name_hi : c.name_en)}</a>`
                )
                .join('')}
            </div>
          </div>
        </div>
      </nav>
    </div>
  </header>
  ${breakingHtml}

  <div class="drawer-backdrop" id="drawer-backdrop"></div>
  <aside class="mobile-drawer" id="mobile-drawer" aria-label="Mobile Navigation" aria-hidden="true">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
      <span class="brand-mark" style="font-size:22px;">T4G<span>News</span></span>
      <button class="icon-btn" type="button" id="menu-close-btn" aria-label="Close menu">&times;</button>
    </div>
    <form action="${langPrefix}/search" method="GET" style="display:flex;gap:6px;margin-bottom:12px;">
      <input class="input" type="search" name="q" placeholder="${lang === 'hi' ? 'खबरें खोजें...' : 'Search news...'}" style="padding:8px 10px;font-size:14px;" />
      <button class="btn btn-primary btn-sm" type="submit">${lang === 'hi' ? 'खोजें' : 'Go'}</button>
    </form>
    <div style="display:flex;gap:8px;margin-bottom:8px;">
      <a class="btn btn-sm" style="flex:1;" href="${escapeHtml(switchUrl)}">${lang === 'hi' ? 'Switch to English' : 'हिन्दी संस्करण'}</a>
      <a class="btn btn-primary btn-sm" style="flex:1;" href="/newsletter">${lang === 'hi' ? 'न्यूज़लेटर' : 'Newsletter'}</a>
    </div>

    <div class="drawer-section-title">${lang === 'hi' ? 'मुख्य सेक्शन' : 'Newsroom'}</div>
    <div class="drawer-grid">
      <a class="drawer-link" href="${langPrefix || '/'}">${lang === 'hi' ? 'होम' : 'Home'}</a>
      <a class="drawer-link" href="${langPrefix}/live" style="color:var(--accent);">&#9679; ${lang === 'hi' ? 'लाइव वायर' : 'Live Wire'}</a>
      <a class="drawer-link" href="${langPrefix}/sports">${lang === 'hi' ? 'खेल / क्रिकेट' : 'Sports Hub'}</a>
      <a class="drawer-link" href="${langPrefix}/notifications">&#128276; ${lang === 'hi' ? 'न्यूज़ अलर्ट' : 'Notifications'}</a>
      <a class="drawer-link" href="${langPrefix}/states">${lang === 'hi' ? 'राज्य और शहर' : 'States & Cities'}</a>
      <a class="drawer-link" href="${langPrefix}/parliament">${lang === 'hi' ? 'संसद / बिल' : 'Parliament'}</a>
      <a class="drawer-link" href="${langPrefix}/latest">${lang === 'hi' ? 'ताज़ा खबरें' : 'Latest'}</a>
      <a class="drawer-link" href="${langPrefix}/trending">${lang === 'hi' ? 'ट्रेंडिंग' : 'Trending'}</a>
      <a class="drawer-link" href="${langPrefix}/briefing">${lang === 'hi' ? 'दैनिक ब्रीफिंग' : 'Briefing'}</a>
      <a class="drawer-link" href="${langPrefix}/explainers">${lang === 'hi' ? 'एक्सप्लेनर्स' : 'Explainers'}</a>
      <a class="drawer-link" href="${langPrefix}/fact-checks">${lang === 'hi' ? 'फैक्ट चेक' : 'Fact Checks'}</a>
      <a class="drawer-link" href="${langPrefix}/saved">${lang === 'hi' ? 'सहेजे गए' : 'Saved'}</a>
      <a class="drawer-link" href="/ebooks">${lang === 'hi' ? 'ई-बुक्स' : 'Ebooks'}</a>
      <a class="drawer-link" href="/novels">${lang === 'hi' ? 'उपन्यास' : 'Novels'}</a>
      <a class="drawer-link" href="/account">${lang === 'hi' ? 'खाता' : 'Account'}</a>
      <a class="drawer-link" href="/sources">${lang === 'hi' ? 'स्रोत' : 'Sources'}</a>
    </div>

    <div class="drawer-section-title">${lang === 'hi' ? 'सभी श्रेणियां' : 'All Categories'}</div>
    <div class="drawer-grid">
      ${opts.categories
        .map(
          (c) =>
            `<a class="drawer-link" href="${langPrefix}/category/${escapeHtml(c.slug)}">${escapeHtml(lang === 'hi' ? c.name_hi : c.name_en)}</a>`
        )
        .join('')}
    </div>
  </aside>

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
          <h3>${lang === 'hi' ? 'विभाग' : 'Sections'}</h3>
          <ul>
            <li><a href="${langPrefix}/live">${lang === 'hi' ? 'लाइव वायर' : 'Live Wire'}</a></li>
            <li><a href="${langPrefix}/sports">${lang === 'hi' ? 'खेल और क्रिकेट' : 'Sports Hub'}</a></li>
            <li><a href="${langPrefix}/notifications">${lang === 'hi' ? 'ब्रेकिंग न्यूज़ अलर्ट' : 'News Alerts'}</a></li>
            <li><a href="${langPrefix}/states">${lang === 'hi' ? 'राज्य और शहर' : 'States & Cities'}</a></li>
            <li><a href="${langPrefix}/parliament">${lang === 'hi' ? 'संसद / लोकसभा / राज्यसभा' : 'Parliament & Bills'}</a></li>
            <li><a href="${langPrefix}/latest">${lang === 'hi' ? 'ताज़ा खबरें' : 'Latest News'}</a></li>
            <li><a href="${langPrefix}/trending">${lang === 'hi' ? 'ट्रेंडिंग' : 'Trending'}</a></li>
            <li><a href="${langPrefix}/briefing">${lang === 'hi' ? 'दैनिक ब्रीफिंग' : 'Daily Briefing'}</a></li>
            <li><a href="${langPrefix}/explainers">${lang === 'hi' ? 'एक्सप्लेनर्स' : 'Explainers'}</a></li>
            <li><a href="${langPrefix}/fact-checks">${lang === 'hi' ? 'फैक्ट चेक' : 'Fact Checks'}</a></li>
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
      <div style="border-top:1px solid rgba(255,255,255,0.12);margin-top:24px;padding-top:16px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;font-size:13px;color:#94a3b8;">
        <span>&copy; ${new Date().getUTCFullYear()} ${BRAND.name}. All rights reserved.</span>
        <span><a href="/rss.xml">RSS</a> &middot; <a href="/sitemap.xml">Sitemap</a> &middot; <a href="/admin">Newsroom Admin</a></span>
      </div>
    </div>
  </footer>

  <nav class="mobile-bottom-nav" aria-label="Mobile Quick Navigation">
    <a class="bottom-nav-item ${opts.canonicalPath === '/' || opts.canonicalPath === '/hi' ? 'active' : ''}" href="${langPrefix || '/'}">
      <span style="font-size:16px;">&#8962;</span><span>${lang === 'hi' ? 'होम' : 'Home'}</span>
    </a>
    <a class="bottom-nav-item ${opts.canonicalPath.endsWith('/live') ? 'active' : ''}" href="${langPrefix}/live">
      <span style="font-size:15px;color:var(--accent);">&#9679;</span><span>${lang === 'hi' ? 'लाइव' : 'Live'}</span>
    </a>
    <a class="bottom-nav-item ${opts.canonicalPath.endsWith('/latest') ? 'active' : ''}" href="${langPrefix}/latest">
      <span style="font-size:16px;">&#128240;</span><span>${lang === 'hi' ? 'ताज़ा' : 'Latest'}</span>
    </a>
    <a class="bottom-nav-item ${opts.canonicalPath.endsWith('/saved') ? 'active' : ''}" href="${langPrefix}/saved">
      <span style="font-size:16px;">&#9733;</span><span>${lang === 'hi' ? 'सहेजे' : 'Saved'}</span>
    </a>
    <button class="bottom-nav-item" type="button" id="bottom-menu-btn">
      <span style="font-size:16px;">&#9776;</span><span>${lang === 'hi' ? 'मेनू' : 'Menu'}</span>
    </button>
  </nav>

  <script>
    (function(){
      const saved = localStorage.getItem('t4g_theme');
      if (saved) document.documentElement.setAttribute('data-theme', saved);

      function syncThemeBtns() {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const deskBtn = document.getElementById('theme-toggle');
        const mobBtn = document.getElementById('theme-toggle-mob');
        if (deskBtn) deskBtn.textContent = isDark ? '${lang === 'hi' ? 'लाइट' : 'Light'}' : '${lang === 'hi' ? 'डार्क' : 'Dark'}';
        if (mobBtn) mobBtn.innerHTML = isDark ? '&#9728;' : '&#9790;';
      }
      syncThemeBtns();

      function toggleTheme() {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('t4g_theme', next);
        syncThemeBtns();
      }
      document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);
      document.getElementById('theme-toggle-mob')?.addEventListener('click', toggleTheme);

      const drawer = document.getElementById('mobile-drawer');
      const backdrop = document.getElementById('drawer-backdrop');
      function openDrawer() {
        drawer?.classList.add('open');
        backdrop?.classList.add('open');
        drawer?.setAttribute('aria-hidden', 'false');
        document.getElementById('menu-open-btn')?.setAttribute('aria-expanded', 'true');
      }
      function closeDrawer() {
        drawer?.classList.remove('open');
        backdrop?.classList.remove('open');
        drawer?.setAttribute('aria-hidden', 'true');
        document.getElementById('menu-open-btn')?.setAttribute('aria-expanded', 'false');
      }
      document.getElementById('menu-open-btn')?.addEventListener('click', openDrawer);
      document.getElementById('bottom-menu-btn')?.addEventListener('click', openDrawer);
      document.getElementById('menu-close-btn')?.addEventListener('click', closeDrawer);
      backdrop?.addEventListener('click', closeDrawer);

      document.getElementById('mob-search-toggle')?.addEventListener('click', function(){
        const bar = document.getElementById('mobile-search-bar');
        bar?.classList.toggle('open');
        if (bar?.classList.contains('open')) document.getElementById('mob-search-input')?.focus();
      });

      const moreBtn = document.getElementById('more-cats-btn');
      const moreDrop = document.getElementById('more-cats-dropdown');
      moreBtn?.addEventListener('click', function(e){
        e.stopPropagation();
        const isOpen = moreDrop?.classList.toggle('open');
        moreBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
      document.addEventListener('click', function(e){
        if (moreDrop && !moreDrop.contains(e.target) && e.target !== moreBtn) {
          moreDrop.classList.remove('open');
          moreBtn?.setAttribute('aria-expanded', 'false');
        }
      });

      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(function(){});
      }

      // Notification Bell, Permission Opt-in & Live Poll Engine
      var notifPanel = document.getElementById('notif-panel');
      var bellMob = document.getElementById('notif-bell-btn-mob');
      var bellDesk = document.getElementById('notif-bell-btn-desk');
      var notifList = document.getElementById('notif-panel-list');
      var permLabel = document.getElementById('notif-perm-status');
      var quickEnableBtn = document.getElementById('notif-quick-enable');
      var NOTIF_LANG = '${lang}';

      function urlBase64ToUint8Array(base64String) {
        var padding = '='.repeat((4 - base64String.length % 4) % 4);
        var base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
        var rawData = atob(base64);
        var outputArray = new Uint8Array(rawData.length);
        for (var i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
        return outputArray;
      }

      function updatePermUi() {
        var optedIn = localStorage.getItem('t4g_notif_enabled') === 'true';
        var perm = ('Notification' in window) ? Notification.permission : 'unsupported';
        if (permLabel) {
          if (perm === 'granted' && optedIn) {
            permLabel.textContent = NOTIF_LANG === 'hi' ? 'अलर्ट चालू हैं' : 'Alerts Active';
          } else if (perm === 'denied') {
            permLabel.textContent = NOTIF_LANG === 'hi' ? 'ब्राउज़र में ब्लॉक है' : 'Blocked in browser';
          } else {
            permLabel.textContent = NOTIF_LANG === 'hi' ? 'अलर्ट बंद हैं' : 'Alerts Off';
          }
        }
        if (quickEnableBtn) {
          quickEnableBtn.style.display = (perm === 'granted' && optedIn) ? 'none' : 'inline-flex';
        }
      }

      window.t4gSyncNotifSubscription = async function() {
        if (localStorage.getItem('t4g_notif_enabled') !== 'true') return;
        var selectedTopics = ['breaking', 'india', 'sports', 'politics', 'artificial-intelligence'];
        try {
          var saved = JSON.parse(localStorage.getItem('t4g_notif_topics') || 'null');
          if (Array.isArray(saved) && saved.length) selectedTopics = saved;
        } catch (e) {}
        var subPayload = null;
        try {
          if ('serviceWorker' in navigator && 'PushManager' in window) {
            var reg = await navigator.serviceWorker.ready;
            var vkRes = await fetch('/api/notifications/vapid-key');
            var vk = await vkRes.json();
            if (vk && vk.publicKey) {
              var existing = await reg.pushManager.getSubscription();
              subPayload = existing || await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(vk.publicKey),
              });
            }
          }
        } catch (e) {}
        var ep = (subPayload && subPayload.endpoint) ? subPayload.endpoint : ('local://' + (localStorage.getItem('t4g_device_id') || (function(){ var d = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('t4g_device_id', d); return d; })()));
        var keys = (subPayload && subPayload.toJSON && subPayload.toJSON().keys) ? subPayload.toJSON().keys : {};
        await fetch('/api/notifications/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subscription: { endpoint: ep, keys: keys },
            language: NOTIF_LANG,
            topics: selectedTopics,
          }),
        }).catch(function(){});
      };

      window.t4gEnableNotifications = async function(arg) {
        if (Array.isArray(arg) && arg.length) {
          localStorage.setItem('t4g_notif_topics', JSON.stringify(arg));
        } else if (!localStorage.getItem('t4g_notif_topics')) {
          localStorage.setItem('t4g_notif_topics', JSON.stringify(['breaking', 'india', 'sports', 'politics', 'artificial-intelligence']));
        }
        var perm = 'granted';
        if ('Notification' in window && Notification.permission !== 'granted') {
          perm = await Notification.requestPermission();
        }
        if (perm !== 'granted') {
          updatePermUi();
          return false;
        }
        localStorage.setItem('t4g_notif_enabled', 'true');
        await window.t4gSyncNotifSubscription();
        updatePermUi();
        return true;
      };

      window.t4gDisableNotifications = async function() {
        localStorage.setItem('t4g_notif_enabled', 'false');
        try {
          if ('serviceWorker' in navigator && 'PushManager' in window) {
            var reg = await navigator.serviceWorker.ready;
            var sub = await reg.pushManager.getSubscription();
            if (sub) {
              await fetch('/api/notifications/unsubscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ endpoint: sub.endpoint }),
              }).catch(function(){});
              await sub.unsubscribe();
            }
          }
        } catch (e) {}
        updatePermUi();
      };

      window.t4gShowSystemNotification = async function(title, body, url) {
        if (!('Notification' in window)) return;
        if (Notification.permission !== 'granted') {
          var ok = await window.t4gEnableNotifications();
          if (!ok) return;
        }
        if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({
            type: 'SHOW_NOTIFICATION',
            payload: { title: title, body: body, url: url || '/' },
          });
        } else {
          try { new Notification(title, { body: body }); } catch (e) {}
        }
      };

      function showNativeAlert(item) {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        if (localStorage.getItem('t4g_notif_enabled') !== 'true') return;
        window.t4gShowSystemNotification(item.title, item.body, item.target_url || '/');
      }

      function renderNotifPanelItems(items) {
        if (!notifList) return;
        if (!items || !items.length) {
          notifList.innerHTML = '<div style="padding:16px;font-size:13px;color:var(--text-muted);">' + (NOTIF_LANG === 'hi' ? 'अभी कोई नया अलर्ट नहीं है।' : 'No recent alerts yet.') + '</div>';
          return;
        }
        var html = '';
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          var badge = it.is_breaking ? '<span style="color:var(--accent);font-weight:700;font-size:11px;margin-right:6px;">BREAKING</span>' : '';
          html += '<a class="notif-item" href="' + String(it.target_url || '/').replace(/"/g, '&quot;') + '">' +
            '<div>' + badge + '<strong style="font-size:13px;line-height:1.35;">' + String(it.title || '').replace(/</g, '&lt;') + '</strong></div>' +
            '<div class="meta" style="margin-top:4px;">' + String(it.body || '').replace(/</g, '&lt;').slice(0, 120) + '</div>' +
            '</a>';
        }
        notifList.innerHTML = html;
      }

      async function pollNotifications(triggerPopup) {
        try {
          var topicsRaw = localStorage.getItem('t4g_notif_topics');
          var topicsParam = '';
          if (topicsRaw) {
            try { topicsParam = '&topics=' + encodeURIComponent(JSON.parse(topicsRaw).join(',')); } catch (e) {}
          }
          var res = await fetch('/api/notifications?lang=' + encodeURIComponent(NOTIF_LANG) + '&limit=10' + topicsParam);
          if (!res.ok) return;
          var data = await res.json();
          var items = data.notifications || [];
          renderNotifPanelItems(items);
          var seenId = localStorage.getItem('t4g_last_seen_notif_id') || '';
          var unread = 0;
          for (var i = 0; i < items.length; i++) {
            if (items[i].id === seenId) break;
            unread++;
          }
          var badges = [document.getElementById('notif-badge-mob'), document.getElementById('notif-badge-desk')];
          for (var b = 0; b < badges.length; b++) {
            if (!badges[b]) continue;
            if (unread > 0) {
              badges[b].textContent = unread > 9 ? '9+' : String(unread);
              badges[b].classList.add('active');
            } else {
              badges[b].classList.remove('active');
            }
          }
          var lastNotified = localStorage.getItem('t4g_last_pushed_notif_id') || '';
          if (triggerPopup && items.length && items[0].id !== lastNotified) {
            localStorage.setItem('t4g_last_pushed_notif_id', items[0].id);
            showNativeAlert(items[0]);
          }
        } catch (e) {}
      }

      function toggleNotifPanel(e) {
        if (e) e.stopPropagation();
        if (!notifPanel) return;
        var isOpen = notifPanel.classList.toggle('open');
        if (isOpen) {
          fetch('/api/notifications?lang=' + encodeURIComponent(NOTIF_LANG) + '&limit=10')
            .then(function(r){ return r.json(); })
            .then(function(d){
              var items = d.notifications || [];
              renderNotifPanelItems(items);
              if (items.length) localStorage.setItem('t4g_last_seen_notif_id', items[0].id);
              document.getElementById('notif-badge-mob')?.classList.remove('active');
              document.getElementById('notif-badge-desk')?.classList.remove('active');
            }).catch(function(){});
        }
      }

      bellMob?.addEventListener('click', toggleNotifPanel);
      bellDesk?.addEventListener('click', toggleNotifPanel);
      quickEnableBtn?.addEventListener('click', function(){ window.t4gEnableNotifications(); });
      document.addEventListener('click', function(e){
        if (notifPanel && notifPanel.classList.contains('open') && !notifPanel.contains(e.target) && e.target !== bellMob && e.target !== bellDesk) {
          notifPanel.classList.remove('open');
        }
      });

      updatePermUi();
      pollNotifications(false);
      setInterval(function(){ pollNotifications(true); }, 90000);
    })();
  </script>
  ${opts.cfAnalyticsToken ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${escapeHtml(opts.cfAnalyticsToken)}"}'></script>` : ''}
</body>
</html>`;
}
