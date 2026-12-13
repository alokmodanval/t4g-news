import { escapeHtml, formatDisplayDate } from '@t4g/shared';
import type {
  ArticleRecord,
  CategoryRecord,
  CityRecord,
  EbookRecord,
  MacroIndicatorRecord,
  NewsSourceRecord,
  NotificationRecord,
  NovelChapterRecord,
  NovelRecord,
  ParliamentBillRecord,
  StateRecord,
  SupportedLanguage,
} from '@t4g/shared';
import { renderArticleCard } from './pages';

export interface LiveWireCardItem {
  title: string;
  summary: string;
  url: string;
  publishedAt: string;
  sourceName: string;
  imageUrl?: string | null;
}

export function renderMacroPulseBar(indicators: MacroIndicatorRecord[], lang: SupportedLanguage = 'en'): string {
  const targetUrl = lang === 'hi' ? '/hi/category/india-progress' : '/category/india-progress';
  if (!indicators.length) {
    return `<section class="macro-bar" aria-label="India Economy Pulse">
      <div>
        <strong>${lang === 'hi' ? 'भारत अर्थव्यवस्था एवं प्रगति पल्स' : 'India Economy & Progress Pulse'}</strong>
        <span style="color:var(--text-muted);font-size:13px;margin-left:8px;">${
          lang === 'hi'
            ? 'विश्व बैंक ओपन डेटा (GDP, महंगाई दर) स्वचालित रूप से सिंक होता है।'
            : 'Official World Bank Open Data (GDP Growth, GDP Size, CPI) syncs automatically.'
        }</span>
      </div>
      <a class="btn btn-primary btn-sm" href="${targetUrl}">${lang === 'hi' ? 'बढ़ता भारत →' : 'India Rising →'}</a>
    </section>`;
  }

  const cards = indicators
    .map(
      (m) => `<div class="macro-item">
        <span class="macro-label">${escapeHtml(lang === 'hi' ? m.label_hi : m.label_en)} (${escapeHtml(m.data_year)})</span>
        <strong class="macro-value">${escapeHtml(m.value_text)}</strong>
        <a class="macro-source" href="${escapeHtml(m.source_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.source_name)}</a>
      </div>`
    )
    .join('');

  return `<section class="macro-bar" aria-label="India Macroeconomic Indicators">
    <div class="macro-grid">${cards}</div>
    <a class="btn btn-primary btn-sm" href="${targetUrl}">${lang === 'hi' ? 'बढ़ता भारत अपडेट' : 'India Rising Updates'}</a>
  </section>`;
}

export function renderLiveWireBody(params: {
  articles: ArticleRecord[];
  categories: CategoryRecord[];
  activeCategory?: string;
  lang: SupportedLanguage;
}): string {
  const { articles, categories, activeCategory, lang } = params;
  const prefix = lang === 'hi' ? '/hi' : '';

  return `
    <section style="margin:22px 0 40px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:10px;">
        <div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
            <span class="breaking-pill"><span class="live-dot"></span> ${lang === 'hi' ? 'लाइव' : 'LIVE WIRE'}</span>
            <span style="font-size:13px;color:var(--text-muted);">${lang === 'hi' ? 'हर 30 मिनट में अपडेट' : 'Updated every 30 minutes'}</span>
          </div>
          <h1 style="font-family:var(--font-serif);font-size:clamp(26px,3.5vw,34px);margin:0;">${
            lang === 'hi' ? 'T4G न्यूज़ लाइव समाचार वायर' : 'T4G News Live Wire'
          }</h1>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <button class="btn btn-sm" type="button" id="live-refresh-btn">${lang === 'hi' ? 'रिफ्रेश करें' : 'Refresh Feed'}</button>
          <label style="font-size:13px;display:flex;align-items:center;gap:6px;cursor:pointer;">
            <input type="checkbox" id="live-autorefresh" checked />
            ${lang === 'hi' ? 'ऑटो-अपडेट (60s)' : 'Auto-refresh (60s)'}
          </label>
        </div>
      </div>

      <div class="pill-row">
        <a class="pill-btn ${!activeCategory ? 'active' : ''}" href="${prefix}/live">${lang === 'hi' ? 'सभी श्रेणियां' : 'All Updates'}</a>
        ${categories
          .filter((c) => c.is_featured === 1)
          .slice(0, 10)
          .map(
            (c) =>
              `<a class="pill-btn ${activeCategory === c.slug ? 'active' : ''}" href="${prefix}/live?category=${escapeHtml(c.slug)}">${escapeHtml(
                lang === 'hi' ? c.name_hi : c.name_en
              )}</a>`
          )
          .join('')}
      </div>

      ${
        articles.length
          ? `<div style="margin-top:20px;">
              ${articles
                .map(
                  (a) => `<article class="live-item ${a.is_breaking ? 'is-breaking' : ''}">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--text-muted);margin-bottom:4px;">
                      <strong style="color:var(--accent);">${formatDisplayDate(a.published_at || a.created_at, lang)}</strong>
                      <span>&middot;</span>
                      <a href="${prefix}/category/${escapeHtml(a.category_slug || 'india')}" style="font-weight:700;color:var(--text);">${escapeHtml(
                    lang === 'hi' ? a.category_name_hi || a.category_name_en || '' : a.category_name_en || ''
                  )}</a>
                      ${a.is_breaking ? `<span class="breaking-pill" style="font-size:10px;padding:1px 6px;">${lang === 'hi' ? 'ब्रेकिंग' : 'Breaking'}</span>` : ''}
                    </div>
                    <h2 style="font-family:var(--font-serif);font-size:20px;margin:0 0 6px;line-height:1.3;">
                      <a href="${prefix}/news/${escapeHtml(a.slug)}">${escapeHtml(a.headline)}</a>
                    </h2>
                    <p style="margin:0;font-size:14px;color:var(--text-muted);">${escapeHtml(a.summary)}</p>
                  </article>`
                )
                .join('')}
            </div>`
          : `<div class="empty-state">${
              lang === 'hi' ? 'पिछले 48 घंटों में इस श्रेणी में कोई लाइव अपडेट नहीं है।' : 'No live wire updates in this category in the last 48 hours.'
            }</div>`
      }
    </section>
    <script>
      (function(){
        document.getElementById('live-refresh-btn')?.addEventListener('click', function(){ location.reload(); });
        setInterval(function(){
          const cb = document.getElementById('live-autorefresh');
          if (cb && cb.checked && !document.hidden) location.reload();
        }, 60000);
      })();
    </script>
  `;
}

export function renderSavedAndPreferencesBody(params: {
  categories: CategoryRecord[];
  lang: SupportedLanguage;
}): string {
  const { categories, lang } = params;
  const prefix = lang === 'hi' ? '/hi' : '';
  return `
    <section style="margin:22px 0 40px;">
      <h1 style="font-family:var(--font-serif);font-size:clamp(26px,3.5vw,34px);margin:0 0 6px;">${
        lang === 'hi' ? 'सहेजे गए लेख और मेरी पसंद' : 'Saved Stories & Personal Feed'
      }</h1>
      <p style="color:var(--text-muted);margin:0 0 20px;">${
        lang === 'hi'
          ? 'अपने पसंदीदा विषय चुनें और ऑफ़लाइन या बाद में पढ़ने के लिए सहेजे गए लेख देखें।'
          : 'Customize your favorite topics for the homepage "For You" feed and manage your saved articles and reading history.'
      }</p>

      <div class="callout" style="margin-bottom:24px;">
        <h2 style="font-size:18px;margin:0 0 10px;">${lang === 'hi' ? 'मेरे पसंदीदा विषय (My Topics)' : 'Customize Your News Topics'}</h2>
        <div class="pill-row" id="topic-prefs-list">
          ${categories
            .map(
              (c) =>
                `<button type="button" class="pill-btn" data-topic-slug="${escapeHtml(c.slug)}">${escapeHtml(
                  lang === 'hi' ? c.name_hi : c.name_en
                )}</button>`
            )
            .join('')}
        </div>
        <div id="topic-prefs-msg" style="font-size:13px;color:var(--text-muted);"></div>
      </div>

      <div class="section-head">
        <h2>${lang === 'hi' ? 'सहेजे गए लेख (Bookmarks)' : 'Bookmarked Articles'}</h2>
        <button class="btn btn-sm" type="button" id="clear-bookmarks-btn">${lang === 'hi' ? 'साफ़ करें' : 'Clear Saved'}</button>
      </div>
      <div id="saved-articles-list" class="grid-cards" style="margin-bottom:28px;">
        <div class="empty-state">${lang === 'hi' ? 'लोड हो रहा है...' : 'Loading saved articles...'}</div>
      </div>

      <div class="section-head">
        <h2>${lang === 'hi' ? 'हाल ही में पढ़े गए लेख' : 'Recently Read History'}</h2>
        <button class="btn btn-sm" type="button" id="clear-history-btn">${lang === 'hi' ? 'इतिहास साफ़ करें' : 'Clear History'}</button>
      </div>
      <div id="reading-history-list" class="grid-cards"></div>
    </section>

    <script>
      (function(){
        const PREFS_KEY = 't4g_topics';
        const BOOKMARKS_KEY = 't4g_bookmarks';
        const HISTORY_KEY = 't4g_history';

        const savedTopics = new Set(JSON.parse(localStorage.getItem(PREFS_KEY) || '[]'));
        document.querySelectorAll('[data-topic-slug]').forEach(btn => {
          const slug = btn.dataset.topicSlug;
          if (savedTopics.has(slug)) btn.classList.add('active');
          btn.addEventListener('click', () => {
            if (savedTopics.has(slug)) savedTopics.delete(slug);
            else savedTopics.add(slug);
            btn.classList.toggle('active');
            localStorage.setItem(PREFS_KEY, JSON.stringify(Array.from(savedTopics)));
            document.getElementById('topic-prefs-msg').textContent = 'Preferences saved! Visit Home to see your tailored "For You" section.';
          });
        });

        function escapeText(v){
          const d = document.createElement('div');
          d.textContent = String(v ?? '');
          return d.innerHTML;
        }

        function renderCardList(containerId, items, emptyText) {
          const el = document.getElementById(containerId);
          if (!el) return;
          if (!items.length) {
            el.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">' + emptyText + '</div>';
            return;
          }
          el.innerHTML = items.map(a => {
            const p = a.language === 'hi' ? '/hi' : '';
            return '<article class="card"><div class="card-body">' +
              '<div class="card-cat">' + escapeText(a.category_name_en || 'News') + '</div>' +
              '<h3 class="card-title"><a href="' + p + '/news/' + escapeText(a.slug) + '">' + escapeText(a.headline) + '</a></h3>' +
              '<p class="card-summary">' + escapeText(a.summary) + '</p>' +
              '</div></article>';
          }).join('');
        }

        async function hydrateSlugs(slugs, containerId, emptyText) {
          if (!slugs.length) { renderCardList(containerId, [], emptyText); return; }
          try {
            const res = await fetch('/api/articles/by-slugs?slugs=' + encodeURIComponent(slugs.join(',')));
            const data = await res.json();
            renderCardList(containerId, data.articles || [], emptyText);
          } catch {
            renderCardList(containerId, [], emptyText);
          }
        }

        const bookmarks = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || '[]');
        const history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
        hydrateSlugs(bookmarks, 'saved-articles-list', 'No saved articles yet. Tap "Bookmark" on any story to save it here.');
        hydrateSlugs(history, 'reading-history-list', 'Your recently read stories will appear here automatically.');

        document.getElementById('clear-bookmarks-btn')?.addEventListener('click', () => {
          localStorage.removeItem(BOOKMARKS_KEY);
          renderCardList('saved-articles-list', [], 'Saved articles cleared.');
        });
        document.getElementById('clear-history-btn')?.addEventListener('click', () => {
          localStorage.removeItem(HISTORY_KEY);
          renderCardList('reading-history-list', [], 'Reading history cleared.');
        });
      })();
    </script>
  `;
}

export function renderEbookReaderBody(ebook: EbookRecord, mediaEnabled: boolean): string {
  return `
    <div class="reading-progress" id="reading-progress"></div>
    <article class="article-wrap">
      <nav style="font-size:13px;color:var(--text-muted);margin-bottom:12px;">
        <a href="/">Home</a> &rsaquo; <a href="/ebooks">Ebooks</a>
      </nav>
      <span class="badge">${escapeHtml(ebook.category)} &middot; ${escapeHtml(ebook.license_type)}</span>
      <h1 style="font-family:var(--font-serif);font-size:34px;margin:10px 0 6px;">${escapeHtml(ebook.title)}</h1>
      ${ebook.subtitle ? `<p style="font-size:18px;color:var(--text-muted);margin:0 0 12px;">${escapeHtml(ebook.subtitle)}</p>` : ''}
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;border-top:1px solid var(--border);border-bottom:1px solid var(--border);padding:10px 0;margin-bottom:20px;font-size:13px;color:var(--text-muted);">
        <span>By <strong>${escapeHtml(ebook.author_name)}</strong> &middot; ${ebook.reading_time_minutes} min read</span>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-sm" type="button" onclick="adjustReaderFont(-2)">A-</button>
          <button class="btn btn-sm" type="button" onclick="adjustReaderFont(2)">A+</button>
          ${mediaEnabled && ebook.allow_download && ebook.r2_file_key ? `<a class="btn btn-primary btn-sm" href="/api/media/${encodeURIComponent(ebook.r2_file_key)}" download>Download ${ebook.file_format.toUpperCase()}</a>` : ''}
        </div>
      </div>
      <div class="disclosure"><strong>Licensing & Attribution:</strong> ${escapeHtml(ebook.license_notes)}</div>
      <div class="article-body">${ebook.content_html || `<p>${escapeHtml(ebook.description)}</p>`}</div>
    </article>
    <script>
      let rSize = 18;
      function adjustReaderFont(d){ rSize = Math.min(26, Math.max(14, rSize + d)); document.documentElement.style.setProperty('--reader-font-size', rSize + 'px'); }
      window.addEventListener('scroll', function(){
        const h = document.documentElement;
        const pct = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100;
        const bar = document.getElementById('reading-progress');
        if (bar) bar.style.width = Math.min(100, Math.max(0, pct)) + '%';
      });
    </script>
  `;
}

export function renderNovelChapterBody(params: {
  novel: NovelRecord;
  chapter: NovelChapterRecord;
  prevChapter?: number | null;
  nextChapter?: number | null;
}): string {
  const { novel, chapter, prevChapter, nextChapter } = params;
  return `
    <div class="reading-progress" id="reading-progress"></div>
    <article class="article-wrap">
      <nav style="font-size:13px;color:var(--text-muted);margin-bottom:12px;">
        <a href="/">Home</a> &rsaquo; <a href="/novels">Novels</a> &rsaquo; <a href="/novels/${escapeHtml(novel.slug)}">${escapeHtml(novel.title)}</a>
      </nav>
      <span class="badge">Chapter ${chapter.chapter_number}</span>
      <h1 style="font-family:var(--font-serif);font-size:32px;margin:8px 0 12px;">${escapeHtml(chapter.title)}</h1>
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;border-top:1px solid var(--border);border-bottom:1px solid var(--border);padding:10px 0;margin-bottom:22px;font-size:13px;color:var(--text-muted);">
        <span>${escapeHtml(novel.title)} by ${escapeHtml(novel.author_name)}</span>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-sm" type="button" onclick="adjustChapterFont(-2)">A-</button>
          <button class="btn btn-sm" type="button" onclick="adjustChapterFont(2)">A+</button>
        </div>
      </div>
      <div class="article-body">${chapter.content_html}</div>
      <nav style="display:flex;justify-content:space-between;margin-top:32px;padding-top:16px;border-top:1px solid var(--border);">
        ${prevChapter ? `<a class="btn" href="/novels/${escapeHtml(novel.slug)}/chapter-${prevChapter}">&larr; Chapter ${prevChapter}</a>` : '<span></span>'}
        <a class="btn" href="/novels/${escapeHtml(novel.slug)}">All Chapters</a>
        ${nextChapter ? `<a class="btn btn-primary" href="/novels/${escapeHtml(novel.slug)}/chapter-${nextChapter}">Chapter ${nextChapter} &rarr;</a>` : '<span></span>'}
      </nav>
    </article>
    <script>
      let cSize = 18;
      function adjustChapterFont(d){ cSize = Math.min(26, Math.max(14, cSize + d)); document.documentElement.style.setProperty('--reader-font-size', cSize + 'px'); }
      window.addEventListener('scroll', function(){
        const h = document.documentElement;
        const pct = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100;
        const bar = document.getElementById('reading-progress');
        if (bar) bar.style.width = Math.min(100, Math.max(0, pct)) + '%';
      });
    </script>
  `;
}

export function renderSourcesRegistryBody(sources: NewsSourceRecord[]): string {
  return `
    <section style="margin:24px 0 40px;">
      <h1 style="font-family:var(--font-serif);font-size:32px;margin:0 0 8px;">Permitted News Sources Registry</h1>
      <p style="color:var(--text-muted);max-width:760px;">T4G News aggregates and summarizes updates exclusively from official public institutions, multilateral bodies, and permitted publisher feeds. Every AI-assisted explainer links back to its primary source.</p>
      <div class="table-wrap" style="margin-top:20px;">
        <table class="editorial-table">
          <thead><tr><th>Source</th><th>Region</th><th>Language</th><th>Tier</th><th>Licensing & Attribution</th><th>Last Verified Sync</th></tr></thead>
          <tbody>
            ${sources
              .map(
                (s) => `<tr>
                  <td><a href="${escapeHtml(s.source_url)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-blue);font-weight:600;">${escapeHtml(s.name)}</a></td>
                  <td>${escapeHtml(s.region)}</td>
                  <td>${escapeHtml(s.language.toUpperCase())}</td>
                  <td><span class="badge">${escapeHtml(s.reliability_tier)}</span></td>
                  <td style="font-size:13px;color:var(--text-muted);">${escapeHtml(s.license_notes)}</td>
                  <td style="font-size:12px;">${s.last_success_at ? formatDisplayDate(s.last_success_at, 'en') : 'Scheduled'}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

export function renderLiveWireCardsHtml(
  items: LiveWireCardItem[],
  heading: string,
  lang: SupportedLanguage = 'en'
): string {
  if (!items.length) return '';
  return `
    <section style="margin:26px 0;">
      <div class="section-head">
        <h2><span class="live-dot" style="color:var(--accent);margin-right:8px;"></span>${escapeHtml(heading)}</h2>
        <span class="badge">${lang === 'hi' ? 'लाइव सत्यापित फ़ीड' : 'Live Verified Wire'}</span>
      </div>
      <div class="grid-cards">
        ${items
          .map(
            (it) => `<article class="card">
              <div class="card-body">
                <div class="card-cat">${escapeHtml(it.sourceName)}</div>
                <h3 class="card-title"><a href="${escapeHtml(it.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(it.title)} &#8599;</a></h3>
                <p class="card-summary">${escapeHtml(it.summary)}</p>
                <div class="card-meta">${formatDisplayDate(it.publishedAt, lang)}</div>
              </div>
            </article>`
          )
          .join('')}
      </div>
    </section>
  `;
}

export function renderStatesDirectoryBody(params: {
  states: Array<StateRecord & { cities: CityRecord[] }>;
  lang: SupportedLanguage;
}): string {
  const { states, lang } = params;
  const prefix = lang === 'hi' ? '/hi' : '';
  const regions = ['All', 'North', 'West', 'South', 'East', 'Central', 'Northeast', 'Islands'];

  return `
    <section style="margin:22px 0 40px;">
      <h1 style="font-family:var(--font-serif);font-size:clamp(26px,3.5vw,36px);margin:0 0 6px;">${
        lang === 'hi' ? 'भारत के सभी राज्य और शहर — क्षेत्रीय समाचार' : 'India States & Cities News Hub'
      }</h1>
      <p style="color:var(--text-muted);margin:0 0 18px;">${
        lang === 'hi'
          ? 'भारत के सभी 28 राज्यों और 8 केंद्र शासित प्रदेशों के अपने राज्य और शहर की ताज़ा खबरें देखें।'
          : 'Browse local and regional updates across all 28 Indian States, 8 Union Territories, and 165+ major cities.'
      }</p>

      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
        <input class="input" id="state-city-filter" type="search" placeholder="${
          lang === 'hi' ? 'राज्य या शहर का नाम खोजें (जैसे: गुजरात, सूरत, पटना)...' : 'Filter by state or city name (e.g. Gujarat, Surat, Patna)...'
        }" style="max-width:440px;" />
      </div>

      <div class="pill-row" id="region-filter-pills">
        ${regions
          .map(
            (r, idx) =>
              `<button type="button" class="pill-btn ${idx === 0 ? 'active' : ''}" data-region="${escapeHtml(r)}">${escapeHtml(r)}</button>`
          )
          .join('')}
      </div>

      <div class="grid-cards" id="states-grid">
        ${states
          .map((st) => {
            const stName = lang === 'hi' ? st.name_hi : st.name_en;
            const cityTags = st.cities
              .map(
                (c) =>
                  `<a class="badge" href="${prefix}/state/${escapeHtml(st.slug)}/${escapeHtml(c.slug)}" style="font-size:11.5px;">${escapeHtml(
                    lang === 'hi' ? c.name_hi : c.name_en
                  )}</a>`
              )
              .join('');
            const searchHaystack = `${st.name_en} ${st.name_hi} ${st.capital_en} ${st.cities.map((c) => `${c.name_en} ${c.name_hi}`).join(' ')}`.toLowerCase();
            return `<article class="card state-card" data-region="${escapeHtml(st.region)}" data-search="${escapeHtml(searchHaystack)}">
              <div class="card-body">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <span class="card-cat">${escapeHtml(st.region)} &middot; ${st.state_type === 'ut' ? 'UT' : 'State'}</span>
                  <span class="badge">${st.article_count ?? 0} ${lang === 'hi' ? 'खबरें' : 'stories'}</span>
                </div>
                <h2 class="card-title"><a href="${prefix}/state/${escapeHtml(st.slug)}">${escapeHtml(stName)}</a></h2>
                <div style="font-size:12px;color:var(--text-muted);">${lang === 'hi' ? 'राजधानी:' : 'Capital:'} ${escapeHtml(
                  lang === 'hi' ? st.capital_hi : st.capital_en
                )}</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">${cityTags}</div>
                <div class="card-meta"><a href="${prefix}/state/${escapeHtml(st.slug)}" style="color:var(--accent-blue);font-weight:700;">${
                  lang === 'hi' ? 'राज्य की खबरें देखें →' : 'Open State Wire →'
                }</a></div>
              </div>
            </article>`;
          })
          .join('')}
      </div>
    </section>

    <script>
      (function(){
        let activeRegion = 'All';
        const cards = Array.from(document.querySelectorAll('.state-card'));
        const input = document.getElementById('state-city-filter');
        function applyFilter() {
          const q = (input?.value || '').trim().toLowerCase();
          cards.forEach(c => {
            const rOk = activeRegion === 'All' || c.dataset.region === activeRegion;
            const qOk = !q || (c.dataset.search || '').includes(q);
            c.style.display = (rOk && qOk) ? 'flex' : 'none';
          });
        }
        input?.addEventListener('input', applyFilter);
        document.getElementById('region-filter-pills')?.addEventListener('click', e => {
          const btn = e.target.closest('button[data-region]');
          if (!btn) return;
          document.querySelectorAll('#region-filter-pills .pill-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          activeRegion = btn.dataset.region || 'All';
          applyFilter();
        });
      })();
    </script>
  `;
}

export function renderStateOrCityPageBody(params: {
  state: StateRecord;
  cities: CityRecord[];
  activeCity?: CityRecord | null;
  customCityName?: string;
  articles: ArticleRecord[];
  liveItems: LiveWireCardItem[];
  lang: SupportedLanguage;
  page?: number;
  hasNext?: boolean;
  basePath: string;
}): string {
  const { state, cities, activeCity, customCityName, articles, liveItems, lang, page = 1, hasNext = false, basePath } = params;
  const prefix = lang === 'hi' ? '/hi' : '';
  const stName = lang === 'hi' ? state.name_hi : state.name_en;
  const cityName = activeCity ? (lang === 'hi' ? activeCity.name_hi : activeCity.name_en) : customCityName || '';

  return `
    <section style="margin:22px 0 40px;">
      <nav aria-label="Breadcrumb" style="font-size:13px;color:var(--text-muted);margin-bottom:10px;">
        <a href="${prefix || '/'}">${lang === 'hi' ? 'होम' : 'Home'}</a> &rsaquo;
        <a href="${prefix}/states">${lang === 'hi' ? 'राज्य और शहर' : 'States & Cities'}</a> &rsaquo;
        <a href="${prefix}/state/${escapeHtml(state.slug)}">${escapeHtml(stName)}</a>
        ${cityName ? ` &rsaquo; <span>${escapeHtml(cityName)}</span>` : ''}
      </nav>

      <h1 style="font-family:var(--font-serif);font-size:clamp(26px,3.5vw,36px);margin:0 0 6px;">${
        cityName
          ? lang === 'hi'
            ? `${cityName} (${stName}) समाचार`
            : `${cityName}, ${stName} News`
          : lang === 'hi'
          ? `${stName} — राज्य और शहर समाचार`
          : `${stName} — State & City News`
      }</h1>
      <p style="color:var(--text-muted);margin:0 0 14px;">${
        lang === 'hi'
          ? 'किसी भी शहर/जिले का चयन करें या नीचे अपने जिले/कस्बे का नाम लिखकर तुरंत खबरें देखें।'
          : `Select any city in ${state.name_en} or type any district/town below for live local coverage.`
      }</p>

      <form action="${prefix}/state/${escapeHtml(state.slug)}" method="GET" style="display:flex;gap:8px;flex-wrap:wrap;max-width:440px;margin-bottom:14px;">
        <input class="input" type="search" name="city" value="${escapeHtml(customCityName || '')}" placeholder="${
          lang === 'hi' ? `${stName} के किसी भी जिले/शहर का नाम लिखें...` : `Any district or town in ${state.name_en}...`
        }" style="flex:1;min-width:200px;padding:8px 12px;" />
        <button class="btn btn-primary btn-sm" type="submit">${lang === 'hi' ? 'खबरें देखें' : 'Load City Wire'}</button>
      </form>

      <div class="pill-row" aria-label="Cities in ${escapeHtml(state.name_en)}">
        <a class="pill-btn ${!cityName ? 'active' : ''}" href="${prefix}/state/${escapeHtml(state.slug)}">${
    lang === 'hi' ? `सभी ${stName}` : `All ${stName}`
  }</a>
        ${cities
          .map(
            (c) =>
              `<a class="pill-btn ${activeCity?.slug === c.slug ? 'active' : ''}" href="${prefix}/state/${escapeHtml(state.slug)}/${escapeHtml(
                c.slug
              )}">${escapeHtml(lang === 'hi' ? c.name_hi : c.name_en)}</a>`
          )
          .join('')}
      </div>

      ${
        articles.length
          ? `<div class="section-head"><h2>${
              lang === 'hi' ? 'T4G न्यूज़ विशेष कवरेज' : 'T4G Newsroom Coverage'
            }</h2></div><div class="grid-cards">${articles.map((a) => renderArticleCard(a, lang)).join('')}</div>`
          : ''
      }

      ${
        page > 1 || hasNext
          ? `<div class="pagination">
              ${page > 1 ? `<a class="btn btn-sm" href="${escapeHtml(basePath)}?page=${page - 1}">&larr; ${lang === 'hi' ? 'पिछला' : 'Previous'}</a>` : ''}
              <span style="font-size:13px;color:var(--text-muted);">${lang === 'hi' ? `पृष्ठ ${page}` : `Page ${page}`}</span>
              ${hasNext ? `<a class="btn btn-primary btn-sm" href="${escapeHtml(basePath)}?page=${page + 1}">${lang === 'hi' ? 'अगला' : 'Next'} &rarr;</a>` : ''}
            </div>`
          : ''
      }

      ${renderLiveWireCardsHtml(
        liveItems,
        cityName
          ? lang === 'hi'
            ? `${cityName} लाइव समाचार वायर`
            : `Live ${cityName} News Wire`
          : lang === 'hi'
          ? `${stName} लाइव समाचार वायर`
          : `Live ${stName} News Wire`,
        lang
      )}

      ${
        !articles.length && !liveItems.length
          ? `<div class="empty-state">${
              lang === 'hi' ? 'अभी ताज़ा क्षेत्रीय अपडेट लोड हो रहे हैं। कृपया कुछ देर बाद पुनः देखें।' : 'Regional updates sync automatically every 30 minutes.'
            }</div>`
          : ''
      }
    </section>
  `;
}

export function renderParliamentPageBody(params: {
  articles: ArticleRecord[];
  bills: ParliamentBillRecord[];
  liveItems: LiveWireCardItem[];
  activeHouse?: string;
  lang: SupportedLanguage;
}): string {
  const { articles, bills, liveItems, activeHouse, lang } = params;
  const prefix = lang === 'hi' ? '/hi' : '';

  return `
    <section style="margin:22px 0 40px;">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
        <span class="breaking-pill"><span class="live-dot"></span> ${lang === 'hi' ? 'संसद ट्रैकर' : 'PARLIAMENT WATCH'}</span>
        <span style="font-size:13px;color:var(--text-muted);">${
          lang === 'hi' ? 'लोकसभा, राज्यसभा और प्रमुख विधेयक (विधेयक / नए कानून)' : 'Lok Sabha, Rajya Sabha & Active Bills (Vidheyak)'
        }</span>
      </div>
      <h1 style="font-family:var(--font-serif);font-size:clamp(26px,3.5vw,36px);margin:0 0 8px;">${
        lang === 'hi' ? 'भारतीय संसद — लोकसभा, राज्यसभा और विधेयक अपडेट' : 'Indian Parliament — Lok Sabha, Rajya Sabha & Bills Tracker'
      }</h1>
      <p style="color:var(--text-muted);margin:0 0 16px;">${
        lang === 'hi'
          ? 'आज लोकसभा और राज्यसभा में क्या हुआ, कौन से विधेयक पेश या पारित हुए, और नए कानूनों की स्थिति जानें।'
          : 'Track daily Lok Sabha & Rajya Sabha proceedings, newly introduced or passed Bills (Vidheyak), and enacted legislation.'
      }</p>

      <div class="pill-row">
        <a class="pill-btn ${!activeHouse ? 'active' : ''}" href="${prefix}/parliament">${lang === 'hi' ? 'सभी संसद अपडेट' : 'All Sansad'}</a>
        <a class="pill-btn ${activeHouse === 'lok_sabha' ? 'active' : ''}" href="${prefix}/parliament?house=lok_sabha">${
    lang === 'hi' ? 'लोकसभा' : 'Lok Sabha'
  }</a>
        <a class="pill-btn ${activeHouse === 'rajya_sabha' ? 'active' : ''}" href="${prefix}/parliament?house=rajya_sabha">${
    lang === 'hi' ? 'राज्यसभा' : 'Rajya Sabha'
  }</a>
        <a class="pill-btn ${activeHouse === 'bill' ? 'active' : ''}" href="${prefix}/parliament?house=bill">${
    lang === 'hi' ? 'विधेयक / बिल' : 'Bills & Vidheyak'
  }</a>
      </div>

      ${
        bills.length
          ? `<section style="margin-bottom:28px;">
              <div class="section-head">
                <h2>${lang === 'hi' ? 'प्रमुख विधेयक और कानून स्थिति' : 'Tracked Bills & Legislative Status'}</h2>
                <span class="badge">${bills.length} ${lang === 'hi' ? 'बिल' : 'tracked'}</span>
              </div>
              <div class="grid-cards">
                ${bills
                  .map(
                    (b) => `<article class="card">
                      <div class="card-body">
                        <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                          <span class="card-cat">${escapeHtml(b.house)}</span>
                          <span class="badge" style="color:var(--accent);">${escapeHtml(b.bill_stage)}</span>
                        </div>
                        <h3 class="card-title"><a href="${escapeHtml(b.source_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
                      lang === 'hi' && b.title_hi ? b.title_hi : b.title_en
                    )} &#8599;</a></h3>
                        <p class="card-summary">${escapeHtml(lang === 'hi' && b.summary_hi ? b.summary_hi : b.summary_en)}</p>
                        <div class="card-meta">${b.ministry ? `${escapeHtml(b.ministry)} &middot; ` : ''}${escapeHtml(b.source_name)}</div>
                      </div>
                    </article>`
                  )
                  .join('')}
              </div>
            </section>`
          : ''
      }

      ${
        articles.length
          ? `<div class="section-head"><h2>${
              lang === 'hi' ? 'संसद कार्यवाही और विशेष रिपोर्ट' : 'Parliament Proceedings & Analysis'
            }</h2></div><div class="grid-cards">${articles.map((a) => renderArticleCard(a, lang)).join('')}</div>`
          : ''
      }

      ${renderLiveWireCardsHtml(
        liveItems,
        lang === 'hi' ? 'लोकसभा / राज्यसभा लाइव समाचार वायर' : 'Live Lok Sabha, Rajya Sabha & Bills Wire',
        lang
      )}
    </section>
  `;
}

export function renderSportsHubBody(params: {
  articles: ArticleRecord[];
  liveItems: LiveWireCardItem[];
  activeSport?: string;
  lang: SupportedLanguage;
}): string {
  const { articles, liveItems, activeSport = 'all', lang } = params;
  const prefix = lang === 'hi' ? '/hi' : '';
  const sportTabs: Array<{ key: string; en: string; hi: string }> = [
    { key: 'all', en: 'All India Sports', hi: 'सभी खेल' },
    { key: 'cricket', en: 'Cricket & IPL', hi: 'क्रिकेट और IPL' },
    { key: 'football', en: 'Football & ISL', hi: 'फुटबॉल और ISL' },
    { key: 'olympics', en: 'Olympics, Athletics & Hockey', hi: 'ओलंपिक, हॉकी और एथलेटिक्स' },
    { key: 'racquet-chess', en: 'Badminton, Tennis & Chess', hi: 'बैडमिंटन, टेनिस और शतरंज' },
    { key: 'kabaddi', en: 'Kabaddi & Domestic', hi: 'कबड्डी और घरेलू खेल' },
    { key: 'esports', en: 'Esports & Gaming', hi: 'ई-स्पोर्ट्स' },
  ];

  return `
    <section style="margin:22px 0 40px;">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
        <span class="breaking-pill"><span class="live-dot"></span> ${lang === 'hi' ? 'स्पोर्ट्स डेस्क' : 'SPORTS DESK'}</span>
        <span style="font-size:13px;color:var(--text-muted);">${
          lang === 'hi' ? 'क्रिकेट, ओलंपिक, फुटबॉल, हॉकी, शतरंज और ई-स्पोर्ट्स' : 'Cricket, IPL, Olympics, Football, Hockey, Chess & Esports'
        }</span>
      </div>
      <h1 style="font-family:var(--font-serif);font-size:clamp(26px,3.5vw,36px);margin:0 0 8px;">${
        lang === 'hi' ? 'भारतीय और विश्व खेल समाचार केंद्र' : 'T4G India & World Sports Hub'
      }</h1>
      <p style="color:var(--text-muted);margin:0 0 16px;">${
        lang === 'hi'
          ? 'टीम इंडिया, IPL, WPL, ISL, ओलंपिक, बैडमिंटन, शतरंज, कबड्डी और खेल जगत के हर बड़े अपडेट एक जगह।'
          : 'Complete coverage of Indian cricket, IPL, ISL football, Olympics, badminton, chess, kabaddi, and domestic tournaments.'
      }</p>

      <div class="pill-row">
        ${sportTabs
          .map(
            (t) =>
              `<a class="pill-btn ${activeSport === t.key ? 'active' : ''}" href="${prefix}/sports${
                t.key === 'all' ? '' : `?sport=${escapeHtml(t.key)}`
              }">${escapeHtml(lang === 'hi' ? t.hi : t.en)}</a>`
          )
          .join('')}
      </div>

      ${
        articles.length
          ? `<div class="section-head"><h2>${
              lang === 'hi' ? 'T4G स्पोर्ट्स विशेष रिपोर्ट' : 'T4G Sports Coverage'
            }</h2></div><div class="grid-cards">${articles.map((a) => renderArticleCard(a, lang)).join('')}</div>`
          : ''
      }

      ${renderLiveWireCardsHtml(
        liveItems,
        lang === 'hi' ? 'लाइव खेल समाचार वायर' : 'Live Sports Wire',
        lang
      )}
    </section>
  `;
}

export function renderNotificationsCenterBody(params: {
  notifications: NotificationRecord[];
  categories: CategoryRecord[];
  lang: SupportedLanguage;
}): string {
  const { notifications, lang } = params;
  const topics = [
    { slug: 'breaking', en: 'Breaking News', hi: 'ब्रेकिंग न्यूज़' },
    { slug: 'india', en: 'India National', hi: 'भारत समाचार' },
    { slug: 'sports', en: 'Cricket & Sports', hi: 'क्रिकेट और खेल' },
    { slug: 'politics', en: 'Parliament & Bills', hi: 'संसद और विधेयक' },
    { slug: 'artificial-intelligence', en: 'AI & Technology', hi: 'एआई और टेक्नोलॉजी' },
    { slug: 'economy', en: 'Economy, RBI & Markets', hi: 'अर्थव्यवस्था और बाज़ार' },
    { slug: 'career-and-jobs', en: 'Jobs & Student Exams', hi: 'नौकरियां और परीक्षाएं' },
  ];

  return `
    <section style="margin:22px 0 40px;">
      <h1 style="font-family:var(--font-serif);font-size:clamp(26px,3.5vw,36px);margin:0 0 8px;">${
        lang === 'hi' ? 'ब्रेकिंग और मुख्य समाचार अलर्ट (Notifications)' : 'Breaking & Main News Notifications'
      }</h1>
      <p style="color:var(--text-muted);margin:0 0 18px;">${
        lang === 'hi'
          ? 'ताज़ा और मुख्य खबरों की तुरंत सूचना पाने के लिए नोटिफिकेशन चालू करें और अपने पसंदीदा विषय चुनें।'
          : 'Turn on browser & mobile PWA alerts so you receive instant notifications for major breaking stories.'
      }</p>

      <div class="callout" style="margin-bottom:24px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:14px;">
          <div>
            <strong style="font-size:17px;">${lang === 'hi' ? 'लाइव अलर्ट स्थिति:' : 'Live Alert Status:'}</strong>
            <span id="notif-page-status" class="badge" style="margin-left:8px;">Checking...</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" type="button" id="notif-page-enable-btn">${
              lang === 'hi' ? 'नोटिफिकेशन चालू करें 🔔' : 'Enable Notifications 🔔'
            }</button>
            <button class="btn btn-sm" type="button" id="notif-page-test-btn">${
              lang === 'hi' ? 'टेस्ट अलर्ट भेजें' : 'Send Test Alert'
            }</button>
            <button class="btn btn-sm" type="button" id="notif-page-disable-btn" style="display:none;">${
              lang === 'hi' ? 'बंद करें' : 'Turn Off'
            }</button>
          </div>
        </div>
        <div style="font-size:13px;font-weight:600;margin-bottom:8px;">${
          lang === 'hi' ? 'किन विषयों की सूचनाएं चाहिए:' : 'Alert Topics:'
        }</div>
        <div class="pill-row" id="notif-page-topics">
          ${topics
            .map(
              (t) =>
                `<button type="button" class="pill-btn" data-notif-topic="${escapeHtml(t.slug)}">${escapeHtml(
                  lang === 'hi' ? t.hi : t.en
                )}</button>`
            )
            .join('')}
        </div>
        <div id="notif-page-msg" style="font-size:13px;color:var(--text-muted);"></div>
      </div>

      <div class="section-head">
        <h2>${lang === 'hi' ? 'हाल की मुख्य समाचार सूचनाएं' : 'Recent Main News Alerts'}</h2>
        <span class="badge">${notifications.length}</span>
      </div>
      ${
        notifications.length
          ? `<div style="display:grid;gap:12px;">
              ${notifications
                .map(
                  (n) => `<a href="${escapeHtml(n.target_url || '/')}" class="card" style="padding:14px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                      <span class="card-cat">${n.is_breaking ? (lang === 'hi' ? 'ब्रेकिंग अलर्ट' : 'BREAKING ALERT') : escapeHtml(n.category_slug || 'TOP NEWS')}</span>
                      <span style="font-size:12px;color:var(--text-muted);">${formatDisplayDate(n.created_at, lang)}</span>
                    </div>
                    <strong style="font-family:var(--font-serif);font-size:18px;line-height:1.3;">${escapeHtml(n.title)}</strong>
                    <p style="margin:6px 0 0;font-size:13.5px;color:var(--text-muted);">${escapeHtml(n.body)}</p>
                  </a>`
                )
                .join('')}
            </div>`
          : `<div class="empty-state">${
              lang === 'hi' ? 'ताज़ा मुख्य समाचार अलर्ट जल्द ही यहां दिखेंगे।' : 'Main breaking news alerts will appear here as stories are published.'
            }</div>`
      }
    </section>

    <script>
      (function(){
        const KEY_ENABLED = 't4g_notif_enabled';
        const KEY_TOPICS = 't4g_notif_topics';
        const defaultTopics = ['breaking', 'india', 'sports', 'politics', 'artificial-intelligence'];
        let selected = new Set(JSON.parse(localStorage.getItem(KEY_TOPICS) || JSON.stringify(defaultTopics)));

        const statusEl = document.getElementById('notif-page-status');
        const msgEl = document.getElementById('notif-page-msg');
        const enableBtn = document.getElementById('notif-page-enable-btn');
        const disableBtn = document.getElementById('notif-page-disable-btn');

        function renderState() {
          const supported = 'Notification' in window;
          const perm = supported ? Notification.permission : 'unsupported';
          const enabled = localStorage.getItem(KEY_ENABLED) === 'true' && perm === 'granted';
          if (statusEl) {
            statusEl.textContent = !supported ? 'Unsupported' : perm === 'denied' ? 'Blocked in Browser' : enabled ? 'Active ✓' : 'Off';
          }
          if (enableBtn) enableBtn.style.display = enabled ? 'none' : 'inline-flex';
          if (disableBtn) disableBtn.style.display = enabled ? 'inline-flex' : 'none';
        }
        renderState();

        document.querySelectorAll('[data-notif-topic]').forEach(btn => {
          const slug = btn.dataset.notifTopic;
          if (selected.has(slug)) btn.classList.add('active');
          btn.addEventListener('click', () => {
            if (selected.has(slug)) selected.delete(slug);
            else selected.add(slug);
            btn.classList.toggle('active');
            localStorage.setItem(KEY_TOPICS, JSON.stringify(Array.from(selected)));
            if (window.t4gSyncNotifSubscription) window.t4gSyncNotifSubscription();
            if (msgEl) msgEl.textContent = '${lang === 'hi' ? 'अलर्ट विषय सहेजे गए।' : 'Alert topics updated.'}';
          });
        });

        enableBtn?.addEventListener('click', async () => {
          if (window.t4gEnableNotifications) {
            const ok = await window.t4gEnableNotifications('${lang}');
            if (msgEl) msgEl.textContent = ok
              ? '${lang === 'hi' ? 'लाइव समाचार नोटिफिकेशन चालू हो गए हैं!' : 'Live news notifications enabled!'}'
              : '${lang === 'hi' ? 'कृपया ब्राउज़र सेटिंग्स से नोटिफिकेशन अनुमति दें।' : 'Please allow notifications in your browser permissions.'}';
            renderState();
          }
        });

        disableBtn?.addEventListener('click', async () => {
          localStorage.setItem(KEY_ENABLED, 'false');
          if (msgEl) msgEl.textContent = '${lang === 'hi' ? 'नोटिफिकेशन बंद कर दिए गए हैं।' : 'Notifications turned off.'}';
          renderState();
        });

        document.getElementById('notif-page-test-btn')?.addEventListener('click', async () => {
          if (window.t4gShowSystemNotification) {
            await window.t4gShowSystemNotification(
              '${lang === 'hi' ? 'T4G न्यूज़ अलर्ट सक्रिय हैं' : 'T4G News Alerts Active'}',
              '${lang === 'hi' ? 'अब आपको मुख्य और ब्रेकिंग समाचारों की तुरंत सूचना मिलेगी।' : 'You will receive alerts for major breaking & top stories.'}',
              '${lang === 'hi' ? '/hi/live' : '/live'}'
            );
          }
        });
      })();
    </script>
  `;
}
