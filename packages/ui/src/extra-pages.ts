import { escapeHtml, formatDisplayDate } from '@t4g/shared';
import type {
  EbookRecord,
  MacroIndicatorRecord,
  NewsSourceRecord,
  NovelChapterRecord,
  NovelRecord,
  SupportedLanguage,
} from '@t4g/shared';

export function renderMacroPulseBar(indicators: MacroIndicatorRecord[], lang: SupportedLanguage = 'en'): string {
  if (!indicators.length) {
    return `<section class="callout" style="margin:18px 0 8px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
      <div>
        <strong>${lang === 'hi' ? 'भारत अर्थव्यवस्था एवं प्रगति पल्स' : 'India Economy & Progress Pulse'}</strong>
        <span style="color:var(--text-muted);font-size:13px;margin-left:8px;">Official World Bank Open Data (GDP Growth, GDP Size, CPI) syncs automatically on the first hourly automation run.</span>
      </div>
      <a class="badge" href="/category/india-progress">${lang === 'hi' ? 'बढ़ता भारत &rarr;' : 'India Rising &rarr;'}</a>
    </section>`;
  }

  const cards = indicators
    .map(
      (m) => `<div style="display:flex;flex-direction:column;gap:2px;padding:8px 14px;border-right:1px solid var(--border);">
        <span style="font-size:11px;text-transform:uppercase;letter-spacing:0.04em;color:var(--text-muted);">${escapeHtml(lang === 'hi' ? m.label_hi : m.label_en)} (${escapeHtml(m.data_year)})</span>
        <strong style="font-size:20px;color:var(--navy);">${escapeHtml(m.value_text)}</strong>
        <a href="${escapeHtml(m.source_url)}" target="_blank" rel="noopener noreferrer" style="font-size:11px;color:var(--accent-blue);">${escapeHtml(m.source_name)}</a>
      </div>`
    )
    .join('');

  return `<section aria-label="India Macroeconomic Indicators" style="margin:18px 0 8px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:10px 14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
    <div style="display:flex;flex-wrap:wrap;align-items:center;">${cards}</div>
    <a class="btn btn-primary" href="/category/india-progress" style="font-size:13px;">${lang === 'hi' ? 'बढ़ता भारत अपडेट' : 'India Rising Updates'}</a>
  </section>`;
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
          <button class="btn" type="button" onclick="adjustReaderFont(-2)">A-</button>
          <button class="btn" type="button" onclick="adjustReaderFont(2)">A+</button>
          ${mediaEnabled && ebook.allow_download && ebook.r2_file_key ? `<a class="btn btn-primary" href="/api/media/${encodeURIComponent(ebook.r2_file_key)}" download>Download ${ebook.file_format.toUpperCase()}</a>` : ''}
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
          <button class="btn" type="button" onclick="adjustChapterFont(-2)">A-</button>
          <button class="btn" type="button" onclick="adjustChapterFont(2)">A+</button>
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
