import { escapeHtml, formatDisplayDate } from '@t4g/shared';
import type {
  ArticleRecord,
  CategoryRecord,
  EbookRecord,
  MacroIndicatorRecord,
  NewsSourceRecord,
  NovelChapterRecord,
  NovelRecord,
  SupportedLanguage,
} from '@t4g/shared';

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
