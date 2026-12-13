import { BRAND, escapeHtml, formatArticleTypeLabel, formatDisplayDate, safeJsonParse } from '@t4g/shared';
import type { ArticleRecord, CategoryRecord, EbookRecord, NovelRecord, SupportedLanguage } from '@t4g/shared';
import { renderLiveWireCardsHtml } from './extra-pages';
import type { LiveWireCardItem } from './extra-pages';

function getCategoryGradient(slug: string | undefined): string {
  switch (slug) {
    case 'india':
    case 'india-progress':
      return 'linear-gradient(135deg, #0b1f3a 0%, #1d4ed8 55%, #b91c1c 100%)';
    case 'artificial-intelligence':
    case 'technology':
    case 'startups':
      return 'linear-gradient(135deg, #0f172a 0%, #312e81 55%, #0284c7 100%)';
    case 'finance':
    case 'economy':
    case 'business':
      return 'linear-gradient(135deg, #064e3b 0%, #0f172a 60%, #1d4ed8 100%)';
    case 'space':
    case 'science':
      return 'linear-gradient(135deg, #090d16 0%, #1e293b 55%, #4338ca 100%)';
    case 'sports':
      return 'linear-gradient(135deg, #7f1d1d 0%, #0b1f3a 65%, #0f766e 100%)';
    default:
      return 'linear-gradient(135deg, #0b1f3a 0%, #1e3a5f 60%, #991b1b 100%)';
  }
}

export function renderArticleMedia(a: ArticleRecord, lang: SupportedLanguage = 'en', isLead = false): string {
  const prefix = a.language === 'hi' ? '/hi' : '';
  const catName = (lang === 'hi' ? a.category_name_hi || a.category_name_en : a.category_name_en) || 'T4G News';
  const fallbackHtml = `<div class="card-cover-fallback" style="background:${getCategoryGradient(a.category_slug)};${
    a.featured_image_url ? 'display:none;' : ''
  }">
    <span class="cover-kicker">${escapeHtml(catName)}</span>
    <span style="font-family:var(--font-serif);font-size:${isLead ? '20px' : '15px'};font-weight:700;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${escapeHtml(
      a.headline
    )}</span>
    <span class="cover-brand">T4G <span style="color:#ef4444;">News</span></span>
  </div>`;

  if (!a.featured_image_url) {
    return `<a href="${prefix}/news/${escapeHtml(a.slug)}" class="card-media">${fallbackHtml}</a>`;
  }

  return `<a href="${prefix}/news/${escapeHtml(a.slug)}" class="card-media">
    <img src="${escapeHtml(a.featured_image_url)}" alt="${escapeHtml(a.featured_image_alt || a.headline)}" ${
    isLead ? '' : 'loading="lazy"'
  } width="${isLead ? 900 : 640}" height="${isLead ? 500 : 360}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';" />
    ${fallbackHtml}
  </a>`;
}

export function renderArticleCard(a: ArticleRecord, lang: SupportedLanguage = 'en'): string {
  const prefix = a.language === 'hi' ? '/hi' : '';
  const catPrefix = lang === 'hi' ? '/hi' : '';
  const catName = lang === 'hi' ? a.category_name_hi || a.category_name_en : a.category_name_en;
  return `<article class="card">
    ${renderArticleMedia(a, lang, false)}
    <div class="card-body">
      <div class="card-cat"><a href="${catPrefix}/category/${escapeHtml(a.category_slug || 'india')}">${escapeHtml(catName || 'News')}</a></div>
      <h3 class="card-title"><a href="${prefix}/news/${escapeHtml(a.slug)}">${escapeHtml(a.headline)}</a></h3>
      <p class="card-summary">${escapeHtml(a.summary)}</p>
      <div class="card-meta">${escapeHtml(a.author_name || 'T4G News Desk')} &middot; ${formatDisplayDate(
    a.published_at || a.created_at,
    lang
  )} &middot; ${a.reading_time_minutes} min</div>
    </div>
  </article>`;
}

export function renderHomePageBody(params: {
  lang: SupportedLanguage;
  latest: ArticleRecord[];
  trending: ArticleRecord[];
  techAi: ArticleRecord[];
  indiaWorld: ArticleRecord[];
  editorsPicks: ArticleRecord[];
  ebooks: EbookRecord[];
  novels: NovelRecord[];
}): string {
  const { lang, latest, trending, techAi, indiaWorld, editorsPicks, ebooks, novels } = params;
  const prefix = lang === 'hi' ? '/hi' : '';
  const lead = latest[0];
  const sideList = latest.slice(1, 6);
  const gridStories = latest.slice(6, 12);

  const heroSection = lead
    ? `<section class="grid-hero" aria-label="Lead Story">
        <article class="card">
          ${renderArticleMedia(lead, lang, true)}
          <div class="card-body" style="padding:20px;">
            <div class="card-cat"><a href="${prefix}/category/${escapeHtml(lead.category_slug || 'india')}">${escapeHtml(
        lang === 'hi' ? lead.category_name_hi || lead.category_name_en || '' : lead.category_name_en || 'Lead Story'
      )}</a></div>
            <h1 class="card-title lead-title"><a href="${lead.language === 'hi' ? '/hi' : ''}/news/${escapeHtml(lead.slug)}">${escapeHtml(
        lead.headline
      )}</a></h1>
            <p class="card-summary" style="font-size:15.5px;">${escapeHtml(lead.summary)}</p>
            <div class="card-meta">${escapeHtml(lead.author_name || 'T4G News Desk')} &middot; ${formatDisplayDate(
        lead.published_at || lead.created_at,
        lang
      )} &middot; ${lead.reading_time_minutes} min</div>
          </div>
        </article>
        <aside class="card" style="padding:18px;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid var(--accent);padding-bottom:6px;margin-bottom:12px;">
            <h2 style="font-family:var(--font-serif);font-size:20px;margin:0;">${lang === 'hi' ? 'ताज़ा सुर्खियां' : 'Latest Headlines'}</h2>
            <a href="${prefix}/live" style="font-size:12px;font-weight:700;color:var(--accent);">&#9679; ${lang === 'hi' ? 'लाइव' : 'Live'}</a>
          </div>
          <div style="display:grid;gap:14px;">
            ${
              sideList
                .map(
                  (a) => `<div style="border-bottom:1px solid var(--border);padding-bottom:10px;">
                    <div class="card-cat">${escapeHtml(lang === 'hi' ? a.category_name_hi || a.category_name_en || '' : a.category_name_en || '')}</div>
                    <a href="${a.language === 'hi' ? '/hi' : ''}/news/${escapeHtml(
                    a.slug
                  )}" style="font-weight:700;font-size:15px;line-height:1.35;display:block;margin-top:2px;">${escapeHtml(a.headline)}</a>
                  </div>`
                )
                .join('') ||
              `<p class="card-summary">${
                lang === 'hi' ? 'ताज़ा सत्यापित सुर्खियां जल्द ही यहां दिखेंगी।' : 'More headlines will appear here as verified stories are published.'
              }</p>`
            }
          </div>
        </aside>
      </section>`
    : `<section class="empty-state" style="margin:28px 0;">
        <h1 style="font-family:var(--font-serif);margin-top:0;color:var(--text);">Welcome to ${BRAND.name}</h1>
        <p style="max-width:620px;margin:0 auto;">${
          lang === 'hi'
            ? 'सत्यापित खबरें जल्द ही प्रकाशित होंगी।'
            : 'Verified news updates and explainers are published automatically every 30 minutes.'
        }</p>
      </section>`;

  return `
    ${heroSection}

    <section style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin:0 0 28px;">
      <a href="${prefix}/states" class="card" style="padding:16px;flex-direction:row;align-items:center;justify-content:space-between;gap:12px;">
        <div>
          <div class="card-cat">${lang === 'hi' ? 'सभी 36 राज्य और 180+ शहर' : 'All 36 States & 180+ Cities'}</div>
          <div style="font-family:var(--font-serif);font-size:17.5px;font-weight:700;">${lang === 'hi' ? 'अपने राज्य और शहर की खबरें' : 'India States & Cities Hub'}</div>
        </div>
        <span class="btn btn-primary btn-sm">&rarr;</span>
      </a>
      <a href="${prefix}/sports" class="card" style="padding:16px;flex-direction:row;align-items:center;justify-content:space-between;gap:12px;">
        <div>
          <div class="card-cat">${lang === 'hi' ? 'क्रिकेट • ओलंपिक • फुटबॉल • IPL' : 'Cricket • Olympics • Football • Chess'}</div>
          <div style="font-family:var(--font-serif);font-size:17.5px;font-weight:700;">${lang === 'hi' ? 'भारत और विश्व खेल समाचार' : 'India Sports News Hub'}</div>
        </div>
        <span class="btn btn-primary btn-sm">&rarr;</span>
      </a>
      <a href="${prefix}/parliament" class="card" style="padding:16px;flex-direction:row;align-items:center;justify-content:space-between;gap:12px;">
        <div>
          <div class="card-cat">${lang === 'hi' ? 'लोकसभा • राज्यसभा • विधेयक' : 'Lok Sabha • Rajya Sabha • Bills'}</div>
          <div style="font-family:var(--font-serif);font-size:17.5px;font-weight:700;">${lang === 'hi' ? 'संसद कार्यवाही और नए कानून' : 'Parliament & Bills Tracker'}</div>
        </div>
        <span class="btn btn-accent btn-sm">&rarr;</span>
      </a>
    </section>

    <section id="for-you-section" style="display:none;">
      <div class="section-head">
        <h2>${lang === 'hi' ? 'आपकी पसंद की खबरें (For You)' : 'For You — Personalized Feed'}</h2>
        <a href="${prefix}/saved">${lang === 'hi' ? 'पसंद बदलें →' : 'Customize topics →'}</a>
      </div>
      <div id="for-you-grid" class="grid-cards"></div>
    </section>

    ${
      gridStories.length
        ? `<section><div class="section-head"><h2>${lang === 'hi' ? 'प्रमुख खबरें' : 'Top Stories'}</h2><a href="${prefix}/latest">${
            lang === 'hi' ? 'सभी देखें →' : 'View all →'
          }</a></div><div class="grid-cards">${gridStories.map((a) => renderArticleCard(a, lang)).join('')}</div></section>`
        : ''
    }

    ${
      trending.length
        ? `<section><div class="section-head"><h2>${lang === 'hi' ? 'ट्रेंडिंग न्यूज़' : 'Trending Now'}</h2><a href="${prefix}/trending">${
            lang === 'hi' ? 'और ट्रेंडिंग →' : 'More trending →'
          }</a></div><div class="grid-cards">${trending.slice(0, 3).map((a) => renderArticleCard(a, lang)).join('')}</div></section>`
        : ''
    }

    ${
      techAi.length
        ? `<section><div class="section-head"><h2>${lang === 'hi' ? 'टेक्नोलॉजी और एआई' : 'AI & Technology'}</h2><a href="${prefix}/category/artificial-intelligence">${
            lang === 'hi' ? 'एआई खबरें →' : 'Explore AI →'
          }</a></div><div class="grid-cards">${techAi.slice(0, 3).map((a) => renderArticleCard(a, lang)).join('')}</div></section>`
        : ''
    }

    ${
      indiaWorld.length
        ? `<section><div class="section-head"><h2>${lang === 'hi' ? 'भारत और दुनिया' : 'India & World'}</h2><a href="${prefix}/category/india">${
            lang === 'hi' ? 'भारत अपडेट्स →' : 'More India →'
          }</a></div><div class="grid-cards">${indiaWorld.slice(0, 3).map((a) => renderArticleCard(a, lang)).join('')}</div></section>`
        : ''
    }

    ${
      editorsPicks.length
        ? `<section><div class="section-head"><h2>${lang === 'hi' ? 'संपादक की पसंद' : "Editor's Picks"}</h2><a href="${prefix}/explainers">${
            lang === 'hi' ? 'एक्सप्लेनर्स →' : 'Explainers →'
          }</a></div><div class="grid-cards">${editorsPicks.slice(0, 3).map((a) => renderArticleCard(a, lang)).join('')}</div></section>`
        : ''
    }

    ${
      ebooks.length || novels.length
        ? `<section>
            <div class="section-head">
              <h2>${lang === 'hi' ? 'ई-बुक्स और उपन्यास लाइब्रेरी' : 'Digital Reading Library'}</h2>
              <a href="/ebooks">${lang === 'hi' ? 'लाइब्रेरी देखें →' : 'Browse library →'}</a>
            </div>
            <div class="grid-cards">
              ${ebooks
                .slice(0, 2)
                .map(
                  (b) =>
                    `<div class="card"><div class="card-body"><span class="badge">Ebook &middot; ${escapeHtml(
                      b.license_type
                    )}</span><h3 class="card-title"><a href="/ebooks/${escapeHtml(b.slug)}">${escapeHtml(
                      b.title
                    )}</a></h3><p class="card-summary">${escapeHtml(b.description)}</p><div class="card-meta">By ${escapeHtml(
                      b.author_name
                    )} &middot; ${b.reading_time_minutes} min</div></div></div>`
                )
                .join('')}
              ${novels
                .slice(0, 2)
                .map(
                  (n) =>
                    `<div class="card"><div class="card-body"><span class="badge">Novel &middot; ${escapeHtml(
                      n.genre
                    )}</span><h3 class="card-title"><a href="/novels/${escapeHtml(n.slug)}">${escapeHtml(
                      n.title
                    )}</a></h3><p class="card-summary">${escapeHtml(n.synopsis)}</p><div class="card-meta">By ${escapeHtml(
                      n.author_name
                    )}</div></div></div>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }

    <section class="callout" style="margin-top:34px;">
      <h2 style="font-family:var(--font-serif);margin:0 0 8px;">${
        lang === 'hi' ? 'T4G दैनिक ब्रीफिंग न्यूज़लेटर' : 'Subscribe to T4G Daily Briefing'
      }</h2>
      <p style="margin:0 0 14px;color:var(--text-muted);">${
        lang === 'hi'
          ? 'भारत, एआई, टेक्नोलॉजी और करियर की सत्यापित खबरें सीधे अपने इनबॉक्स में पाएं।'
          : 'Verified India, AI, technology, and career headlines delivered directly to your inbox—zero spam.'
      }</p>
      <form id="newsletter-form" style="display:flex;gap:10px;flex-wrap:wrap;max-width:520px;">
        <input class="input" type="email" name="email" required placeholder="you@example.com" style="flex:1;min-width:210px;" />
        <button class="btn btn-primary" type="submit">${lang === 'hi' ? 'सदस्यता लें' : 'Subscribe'}</button>
      </form>
      <div id="newsletter-msg" style="margin-top:8px;font-size:14px;"></div>
    </section>

    <script>
      document.getElementById('newsletter-form')?.addEventListener('submit', async function(e){
        e.preventDefault();
        const email = new FormData(e.target).get('email');
        const msg = document.getElementById('newsletter-msg');
        const res = await fetch('/api/newsletter/subscribe', {
          method: 'POST', headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ email, language: '${lang}' })
        });
        const data = await res.json();
        msg.textContent = data.message || (res.ok ? 'Subscribed!' : 'Subscription failed.');
      });

      (async function(){
        try {
          const topics = JSON.parse(localStorage.getItem('t4g_topics') || '[]');
          if (!Array.isArray(topics) || !topics.length) return;
          const res = await fetch('/api/articles?lang=${lang}&categories=' + encodeURIComponent(topics.join(',')) + '&limit=3');
          if (!res.ok) return;
          const data = await res.json();
          const list = data.articles || [];
          if (!list.length) return;
          const sec = document.getElementById('for-you-section');
          const grid = document.getElementById('for-you-grid');
          if (!sec || !grid) return;
          const esc = (s) => { const d = document.createElement('div'); d.textContent = String(s ?? ''); return d.innerHTML; };
          grid.innerHTML = list.map(a => {
            const p = a.language === 'hi' ? '/hi' : '';
            return '<article class="card"><div class="card-body">' +
              '<div class="card-cat">' + esc(a.category_name_en || 'News') + '</div>' +
              '<h3 class="card-title"><a href="' + p + '/news/' + esc(a.slug) + '">' + esc(a.headline) + '</a></h3>' +
              '<p class="card-summary">' + esc(a.summary) + '</p>' +
              '</div></article>';
          }).join('');
          sec.style.display = 'block';
        } catch {}
      })();
    </script>
  `;
}

export function renderArticlePageBody(params: {
  article: ArticleRecord;
  sources: Array<{ source_name: string; source_url: string; source_published_at: string | null }>;
  related: ArticleRecord[];
  siteUrl: string;
  translatedSlug?: string | null;
}): string {
  const { article: a, sources, related, siteUrl, translatedSlug } = params;
  const takeaways = safeJsonParse<string[]>(a.key_takeaways, []);
  const timeline = safeJsonParse<Array<{ date: string; event: string }>>(a.timeline_json, []);
  const faq = safeJsonParse<Array<{ question: string; answer: string }>>(a.faq_json, []);
  const entities = safeJsonParse<string[]>(a.entities_json, []);
  const prefix = a.language === 'hi' ? '/hi' : '';
  const fullUrl = `${siteUrl}${prefix}/news/${a.slug}`;
  const encodedUrl = encodeURIComponent(fullUrl);
  const encodedTitle = encodeURIComponent(a.headline);
  const catLabel = a.language === 'hi' ? a.category_name_hi || a.category_name_en || 'समाचार' : a.category_name_en || 'News';
  const typeLabel = formatArticleTypeLabel(a.article_type, a.language);
  const counterpartUrl = translatedSlug ? (a.language === 'hi' ? `/news/${translatedSlug}` : `/hi/news/${translatedSlug}`) : null;

  return `
    <div class="reading-progress" id="reading-progress"></div>
    <article class="article-wrap" itemscope itemtype="https://schema.org/NewsArticle">
      <nav aria-label="Breadcrumb" style="font-size:13px;color:var(--text-muted);margin-bottom:12px;">
        <a href="${prefix || '/'}">${a.language === 'hi' ? 'होम' : 'Home'}</a> &rsaquo;
        <a href="${prefix}/category/${escapeHtml(a.category_slug || 'india')}">${escapeHtml(catLabel)}</a>
      </nav>

      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px;">
        <span class="badge" style="color:var(--accent);">${escapeHtml(catLabel)}</span>
        ${a.article_type !== 'news' ? `<span class="badge">${escapeHtml(typeLabel)}</span>` : ''}
        ${a.is_breaking ? `<span class="breaking-pill" style="font-size:11px;">${a.language === 'hi' ? 'ब्रेकिंग' : 'Breaking'}</span>` : ''}
        ${a.is_sponsored ? '<span class="badge">Sponsored</span>' : ''}
        ${
          counterpartUrl
            ? `<a class="badge" href="${escapeHtml(counterpartUrl)}" style="color:var(--accent-blue);">${
                a.language === 'hi' ? 'Read in English →' : 'हिन्दी में पढ़ें →'
              }</a>`
            : ''
        }
      </div>

      <h1 itemprop="headline" style="font-family:var(--font-serif);font-size:clamp(26px,4vw,40px);line-height:1.18;margin:0 0 12px;">${escapeHtml(
        a.headline
      )}</h1>
      ${a.subheading ? `<p style="font-size:18px;color:var(--text-muted);margin:0 0 16px;">${escapeHtml(a.subheading)}</p>` : ''}

      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;border-top:1px solid var(--border);border-bottom:1px solid var(--border);padding:12px 0;margin-bottom:20px;font-size:13px;color:var(--text-muted);">
        <div>
          ${a.language === 'hi' ? 'लेखक:' : 'By'} <a href="/author/${escapeHtml(a.author_slug || 't4g-news-desk')}" style="font-weight:700;color:var(--text);">${escapeHtml(
    a.author_name || 'T4G News Editorial Desk'
  )}</a>
          &middot; <time datetime="${escapeHtml(a.published_at || a.created_at)}">${formatDisplayDate(a.published_at || a.created_at, a.language)}</time>
          ${a.source_published_at ? `<br/>${a.language === 'hi' ? 'मूल स्रोत समय:' : 'Source time:'} ${formatDisplayDate(a.source_published_at, a.language)}` : ''}
          &middot; ${a.reading_time_minutes} ${a.language === 'hi' ? 'मिनट पठन' : 'min read'}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <button class="btn btn-sm" type="button" onclick="adjustFont(-2)" aria-label="Decrease font size">A-</button>
          <button class="btn btn-sm" type="button" onclick="adjustFont(2)" aria-label="Increase font size">A+</button>
          <button class="btn btn-sm" type="button" id="tts-btn">${a.language === 'hi' ? 'सुनें' : 'Listen'}</button>
          <button class="btn btn-sm" type="button" id="bookmark-btn">${a.language === 'hi' ? 'सहेजें' : 'Bookmark'}</button>
        </div>
      </div>

      ${
        a.featured_image_url
          ? `<figure style="margin:0 0 22px;"><img src="${escapeHtml(a.featured_image_url)}" alt="${escapeHtml(
              a.featured_image_alt || a.headline
            )}" style="width:100%;border-radius:var(--radius);" onerror="this.parentElement.style.display='none';" /><figcaption style="font-size:12px;color:var(--text-muted);margin-top:6px;">${escapeHtml(
              a.featured_image_credit || a.featured_image_alt
            )}</figcaption></figure>`
          : ''
      }

      ${
        takeaways.length
          ? `<section class="callout" aria-label="Key Takeaways"><h2 style="font-size:17px;margin:0 0 8px;">${
              a.language === 'hi' ? 'मुख्य बिंदु' : 'Key Takeaways'
            }</h2><ul style="margin:0;padding-left:20px;">${takeaways.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul></section>`
          : ''
      }

      <p style="font-size:18.5px;font-weight:500;margin-bottom:22px;">${escapeHtml(a.summary)}</p>

      <div class="article-body" id="article-body-content" itemprop="articleBody">
        ${a.body_html}
      </div>

      ${
        a.background_context
          ? `<section class="callout"><h2 style="font-size:18px;margin:0 0 6px;">${
              a.language === 'hi' ? 'पृष्ठभूमि और संदर्भ' : 'Background & Context'
            }</h2><p style="margin:0;">${escapeHtml(a.background_context)}</p></section>`
          : ''
      }
      ${
        a.why_it_matters
          ? `<section class="callout"><h2 style="font-size:18px;margin:0 0 6px;">${
              a.language === 'hi' ? 'यह क्यों महत्वपूर्ण है' : 'Why This Matters'
            }</h2><p style="margin:0;">${escapeHtml(a.why_it_matters)}</p></section>`
          : ''
      }

      ${
        timeline.length
          ? `<section style="margin:26px 0;"><h2 style="font-family:var(--font-serif);font-size:22px;">${
              a.language === 'hi' ? 'घटनाक्रम' : 'Timeline'
            }</h2><ul>${timeline.map((t) => `<li><strong>${escapeHtml(t.date)}:</strong> ${escapeHtml(t.event)}</li>`).join('')}</ul></section>`
          : ''
      }

      ${
        faq.length
          ? `<section style="margin:26px 0;"><h2 style="font-family:var(--font-serif);font-size:22px;">${
              a.language === 'hi' ? 'अक्सर पूछे जाने वाले प्रश्न' : 'Frequently Asked Questions'
            }</h2>${faq
              .map(
                (f) =>
                  `<details style="border:1px solid var(--border);border-radius:var(--radius);padding:12px 14px;margin-bottom:10px;"><summary style="font-weight:700;cursor:pointer;">${escapeHtml(
                    f.question
                  )}</summary><p style="margin:8px 0 0;color:var(--text-muted);">${escapeHtml(f.answer)}</p></details>`
              )
              .join('')}</section>`
          : ''
      }

      ${
        entities.length
          ? `<div class="pill-row" aria-label="Topics">${entities
              .slice(0, 6)
              .map(
                (ent) =>
                  `<a class="badge" href="/topic/${escapeHtml(ent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))}">#${escapeHtml(
                    ent
                  )}</a>`
              )
              .join('')}</div>`
          : ''
      }

      ${
        sources.length
          ? `<section style="margin:24px 0;padding:16px;background:var(--surface);border-radius:var(--radius);"><h2 style="font-size:16px;margin:0 0 8px;">${
              a.language === 'hi' ? 'स्रोत और प्राथमिक संदर्भ' : 'Sources & Primary References'
            }</h2><ul style="margin:0;padding-left:20px;font-size:14px;">${sources
              .map(
                (s) =>
                  `<li><a href="${escapeHtml(s.source_url)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-blue);text-decoration:underline;">${escapeHtml(
                    s.source_name
                  )}</a></li>`
              )
              .join('')}</ul></section>`
          : ''
      }

      ${
        a.is_ai_assisted
          ? `<div class="disclosure"><strong>AI Assistance Disclosure:</strong> ${escapeHtml(
              a.ai_disclosure_text
            )} <a href="/ai-disclosure" style="text-decoration:underline;">Read our AI Policy</a>.</div>`
          : ''
      }

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:20px 0;">
        <button class="btn btn-primary btn-sm" type="button" id="native-share-btn" style="display:none;">Share</button>
        <a class="btn btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodedTitle}%20${encodedUrl}">WhatsApp</a>
        <a class="btn btn-sm" target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}">Telegram</a>
        <a class="btn btn-sm" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}">LinkedIn</a>
        <button class="btn btn-sm" type="button" onclick="navigator.clipboard?.writeText('${escapeHtml(fullUrl)}');this.textContent='Copied!';">Copy Link</button>
      </div>

      <details style="margin:24px 0;border:1px solid var(--border);border-radius:var(--radius);padding:14px;">
        <summary style="font-weight:600;cursor:pointer;">${
          a.language === 'hi' ? 'तथ्यात्मक त्रुटि की रिपोर्ट करें' : 'Report a factual error or request a correction'
        }</summary>
        <form id="correction-form" style="display:grid;gap:10px;margin-top:12px;">
          <input class="input" type="email" name="email" placeholder="Your email (optional)" />
          <textarea class="textarea" name="description" rows="3" required placeholder="Describe the factual issue and provide a verifiable reference..."></textarea>
          <button class="btn btn-primary btn-sm" type="submit" style="width:fit-content;">Submit Correction Report</button>
          <div id="correction-msg" style="font-size:13px;"></div>
        </form>
      </details>

      ${
        related.length
          ? `<section style="margin-top:34px;"><div class="section-head"><h2>${
              a.language === 'hi' ? 'संबंधित खबरें' : 'Related Coverage'
            }</h2></div><div class="grid-cards">${related.slice(0, 3).map((r) => renderArticleCard(r, a.language)).join('')}</div></section>`
          : ''
      }
    </article>

    <script>
      let fontSize = Number(localStorage.getItem('t4g_font_size') || 18);
      document.documentElement.style.setProperty('--reader-font-size', fontSize + 'px');
      function adjustFont(delta){
        fontSize = Math.min(26, Math.max(14, fontSize + delta));
        localStorage.setItem('t4g_font_size', String(fontSize));
        document.documentElement.style.setProperty('--reader-font-size', fontSize + 'px');
      }
      window.addEventListener('scroll', function(){
        const h = document.documentElement;
        const pct = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)) * 100;
        const bar = document.getElementById('reading-progress');
        if (bar) bar.style.width = Math.min(100, Math.max(0, pct)) + '%';
      });
      if (navigator.share) {
        const sBtn = document.getElementById('native-share-btn');
        if (sBtn) {
          sBtn.style.display = 'inline-flex';
          sBtn.addEventListener('click', () => navigator.share({ title: ${JSON.stringify(a.headline)}, url: ${JSON.stringify(fullUrl)} }).catch(() => {}));
        }
      }
      document.getElementById('tts-btn')?.addEventListener('click', function(){
        if (!('speechSynthesis' in window)) return alert('Text-to-speech not supported in this browser.');
        if (speechSynthesis.speaking) { speechSynthesis.cancel(); this.textContent = '${a.language === 'hi' ? 'सुनें' : 'Listen'}'; return; }
        const text = document.getElementById('article-body-content')?.innerText || '';
        const u = new SpeechSynthesisUtterance(text);
        u.lang = '${a.language === 'hi' ? 'hi-IN' : 'en-IN'}';
        u.onend = () => { this.textContent = '${a.language === 'hi' ? 'सुनें' : 'Listen'}'; };
        speechSynthesis.speak(u);
        this.textContent = '${a.language === 'hi' ? 'रोकें' : 'Stop'}';
      });
      (function(){
        const slug = ${JSON.stringify(a.slug)};
        const hist = JSON.parse(localStorage.getItem('t4g_history') || '[]').filter(s => s !== slug);
        hist.unshift(slug);
        localStorage.setItem('t4g_history', JSON.stringify(hist.slice(0, 15)));
        const saved = JSON.parse(localStorage.getItem('t4g_bookmarks') || '[]');
        const bBtn = document.getElementById('bookmark-btn');
        if (bBtn && saved.includes(slug)) bBtn.textContent = '${a.language === 'hi' ? 'सहेजा गया ✓' : 'Saved ✓'}';
        bBtn?.addEventListener('click', async function(){
          const cur = JSON.parse(localStorage.getItem('t4g_bookmarks') || '[]');
          const exists = cur.includes(slug);
          const next = exists ? cur.filter(s => s !== slug) : [slug, ...cur];
          localStorage.setItem('t4g_bookmarks', JSON.stringify(next.slice(0, 30)));
          this.textContent = exists ? '${a.language === 'hi' ? 'सहेजें' : 'Bookmark'}' : '${a.language === 'hi' ? 'सहेजा गया ✓' : 'Saved ✓'}';
          try {
            const meRes = await fetch('/api/auth/me');
            const me = meRes.ok ? await meRes.json() : null;
            if (me && me.authenticated) {
              await fetch('/api/user/bookmarks', {
                method: 'POST', headers: {'Content-Type':'application/json'},
                body: JSON.stringify({ item_type: 'article', item_id: '${escapeHtml(a.id)}' })
              });
            }
          } catch {}
        });
      })();
      document.getElementById('correction-form')?.addEventListener('submit', async function(e){
        e.preventDefault();
        const fd = new FormData(e.target);
        const res = await fetch('/api/articles/${escapeHtml(a.id)}/corrections', {
          method: 'POST', headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ reporter_email: fd.get('email'), issue_description: fd.get('description') })
        });
        document.getElementById('correction-msg').textContent = res.ok ? 'Thank you. Your report has been logged for editorial review.' : 'Could not submit report.';
      });
    </script>
  `;
}

export function renderListingPageBody(params: {
  title: string;
  description?: string;
  articles: ArticleRecord[];
  liveItems?: LiveWireCardItem[];
  lang?: SupportedLanguage;
  selectedLang?: string;
  query?: string;
  categories?: CategoryRecord[];
  page?: number;
  hasNext?: boolean;
  basePath?: string;
}): string {
  const lang = params.lang || 'en';
  const selectedLang = params.selectedLang ?? '';
  const page = params.page ?? 1;
  const basePath = params.basePath || '';
  const liveItems = params.liveItems ?? [];
  const buildPageHref = (p: number) => {
    const sp = new URLSearchParams();
    if (params.query) sp.set('q', params.query);
    if (selectedLang) sp.set('lang', selectedLang);
    else if (lang === 'hi' && !basePath.startsWith('/hi')) sp.set('lang', 'hi');
    if (p > 1) sp.set('page', String(p));
    const qs = sp.toString();
    return `${basePath}${qs ? `?${qs}` : ''}`;
  };

  return `
    <section style="margin:22px 0 36px;">
      <h1 style="font-family:var(--font-serif);font-size:clamp(26px,3.5vw,34px);margin:0 0 8px;">${escapeHtml(params.title)}</h1>
      ${params.description ? `<p style="color:var(--text-muted);margin:0 0 18px;">${escapeHtml(params.description)}</p>` : ''}
      ${
        params.query !== undefined
          ? `<form action="${lang === 'hi' ? '/hi/search' : '/search'}" method="GET" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:22px;max-width:680px;">
              <input class="input" type="search" name="q" value="${escapeHtml(params.query)}" placeholder="${
              lang === 'hi' ? 'खबरें, शहर, जिला, विषय खोजें...' : 'Search headlines, cities, topics...'
            }" style="flex:1;min-width:210px;" />
              <select class="select" name="lang" style="width:auto;">
                <option value="" ${selectedLang === '' ? 'selected' : ''}>${lang === 'hi' ? 'सभी भाषाएं' : 'All Languages'}</option>
                <option value="en" ${selectedLang === 'en' ? 'selected' : ''}>English</option>
                <option value="hi" ${selectedLang === 'hi' ? 'selected' : ''}>Hindi</option>
              </select>
              <button class="btn btn-primary" type="submit">${lang === 'hi' ? 'खोजें' : 'Search'}</button>
            </form>`
          : ''
      }
      ${
        params.articles.length
          ? `<div class="grid-cards">${params.articles.map((a) => renderArticleCard(a, lang)).join('')}</div>`
          : liveItems.length
          ? ''
          : `<div class="empty-state">${
              lang === 'hi'
                ? 'इस श्रेणी में अभी कोई प्रकाशित लेख उपलब्ध नहीं है। अन्य श्रेणियां या लाइव वायर देखें।'
                : 'No published articles in this section yet. Explore Latest News or the Live Wire for recent coverage.'
            }</div>`
      }
      ${
        basePath && (page > 1 || params.hasNext)
          ? `<div class="pagination">
              ${page > 1 ? `<a class="btn btn-sm" href="${escapeHtml(buildPageHref(page - 1))}">&larr; ${lang === 'hi' ? 'पिछला' : 'Previous'}</a>` : ''}
              <span style="font-size:13px;color:var(--text-muted);">${lang === 'hi' ? `पृष्ठ ${page}` : `Page ${page}`}</span>
              ${params.hasNext ? `<a class="btn btn-primary btn-sm" href="${escapeHtml(buildPageHref(page + 1))}">${lang === 'hi' ? 'अगला' : 'Next'} &rarr;</a>` : ''}
            </div>`
          : ''
      }
      ${renderLiveWireCardsHtml(
        liveItems,
        lang === 'hi' ? `${params.title} — लाइव समाचार वायर` : `${params.title} — Live News Wire`,
        lang
      )}
    </section>
  `;
}

export function renderAdminDashboardBody(mediaEnabled: boolean): string {
  return `
    <section style="margin:24px 0 40px;">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:20px;">
        <div>
          <h1 style="font-family:var(--font-serif);margin:0;">T4G News — Newsroom & Automation Admin</h1>
          <p style="margin:4px 0 0;color:var(--text-muted);font-size:14px;">30-minute verified ingestion, 7-day auto-retention, editorial review, and source registry.</p>
        </div>
        <div id="admin-toolbar" style="display:none;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" type="button" id="btn-trigger-run">Run Ingestion Now</button>
          <button class="btn btn-sm" type="button" id="btn-run-cleanup">Prune &gt;7d Old News</button>
          <button class="btn btn-sm" type="button" id="btn-refresh-admin">Refresh</button>
          <button class="btn btn-sm" type="button" id="btn-admin-logout">Sign Out</button>
        </div>
      </div>

      <div id="admin-auth-box" class="card" style="max-width:440px;padding:20px;margin-bottom:24px;display:none;">
        <h2 style="margin:0 0 12px;font-size:18px;">Administrator Sign In</h2>
        <form id="admin-login-form" style="display:grid;gap:10px;">
          <input class="input" type="email" name="email" required placeholder="Admin email" />
          <input class="input" type="password" name="password" required placeholder="Password" />
          <button class="btn btn-primary" type="submit">Sign In</button>
          <div id="admin-login-msg" style="font-size:13px;color:var(--accent);"></div>
        </form>
      </div>

      <div id="admin-console" style="display:none;">
        <div id="admin-action-toast" class="disclosure" style="display:none;margin-bottom:18px;"></div>
        <div id="admin-metrics" class="grid-cards" style="margin-bottom:24px;"></div>

        <div class="section-head">
          <h2>Pending Editorial Review Queue</h2>
          <button class="btn btn-primary btn-sm" type="button" id="btn-bulk-approve" style="display:none;">Approve All Pending</button>
        </div>
        <div id="pending-queue" class="table-wrap" style="margin-bottom:28px;"></div>

        <div class="section-head"><h2>Recent Published Articles (Manage / Breaking / Delete)</h2></div>
        <div id="recent-articles-list" class="table-wrap" style="margin-bottom:28px;"></div>

        <div class="section-head"><h2>Publish / Create Article</h2></div>
        <form id="create-article-form" class="card" style="padding:20px;display:grid;gap:12px;margin-bottom:28px;">
          <input class="input" name="headline" required placeholder="Headline" />
          <input class="input" name="subheading" placeholder="Subheading" />
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;">
            <select class="select" name="category_slug" id="admin-category-select"></select>
            <select class="select" name="language"><option value="en">English</option><option value="hi">Hindi</option></select>
            <select class="select" name="article_type"><option value="news">News</option><option value="explainer">Explainer</option><option value="briefing">Briefing</option><option value="fact_check">Fact Check</option><option value="opinion">Opinion</option></select>
            <select class="select" name="workflow_status"><option value="draft">Save Draft</option><option value="published">Publish Now</option></select>
          </div>
          <textarea class="textarea" name="summary" rows="2" required placeholder="Concise factual summary..."></textarea>
          <textarea class="textarea" name="body_html" rows="6" required placeholder="<p>Full article HTML...</p>"></textarea>
          <button class="btn btn-primary" type="submit" style="width:fit-content;">Save Article</button>
          <div id="create-article-msg" style="font-size:13px;"></div>
        </form>

        <div class="section-head"><h2>Add Permitted News Source</h2></div>
        <form id="add-source-form" class="card" style="padding:20px;display:grid;gap:10px;margin-bottom:24px;">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
            <input class="input" name="name" required placeholder="Source Name (e.g. ISRO Press Releases)" />
            <input class="input" name="source_url" required placeholder="https://example.gov.in" />
            <input class="input" name="feed_url" required placeholder="https://example.gov.in/rss.xml" />
            <select class="select" name="source_type"><option value="rss">RSS 2.0</option><option value="atom">Atom</option><option value="json_feed">JSON Feed</option></select>
            <select class="select" name="region"><option value="IN">India (IN)</option><option value="GLOBAL">Global</option></select>
            <select class="select" name="language"><option value="en">English</option><option value="hi">Hindi</option></select>
          </div>
          <input class="input" name="license_notes" required placeholder="License / attribution policy notes" />
          <button class="btn btn-primary" type="submit" style="width:fit-content;">Add News Source</button>
          <div id="add-source-msg" style="font-size:13px;"></div>
        </form>

        ${
          mediaEnabled
            ? `<div class="section-head"><h2>Upload Media / Ebook to Cloudflare R2</h2></div>
        <form id="r2-upload-form" class="card" style="padding:20px;display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:24px;">
          <input class="input" type="file" name="file" required accept="image/webp,image/png,image/jpeg,application/pdf,application/epub+zip" style="max-width:340px;" />
          <button class="btn btn-primary" type="submit">Upload to R2</button>
          <span id="r2-upload-msg" style="font-size:13px;"></span>
        </form>`
            : ''
        }

        <div class="section-head"><h2>Permitted News Sources</h2></div>
        <div id="sources-list" class="table-wrap" style="margin-bottom:28px;"></div>

        <div class="section-head"><h2>Recent Automation Runs (Every 30 Minutes)</h2></div>
        <div id="automation-logs" class="table-wrap"></div>
      </div>
    </section>

    <script>
      function escapeCell(value) {
        const span = document.createElement('span');
        span.textContent = String(value ?? '');
        return span.innerHTML.replace(/"/g, '&quot;');
      }
      function showToast(msg) {
        const t = document.getElementById('admin-action-toast');
        if (!t) return;
        t.textContent = msg;
        t.style.display = 'block';
      }

      async function loadAdmin() {
        const authRes = await fetch('/api/auth/me');
        const authData = await authRes.json();
        const role = authData?.user?.role_name;
        if (!authData.authenticated || !['admin', 'editor', 'author', 'reviewer'].includes(role)) {
          document.getElementById('admin-auth-box').style.display = 'block';
          document.getElementById('admin-console').style.display = 'none';
          document.getElementById('admin-toolbar').style.display = 'none';
          return;
        }
        const res = await fetch('/api/admin/overview');
        if (!res.ok) {
          document.getElementById('admin-auth-box').style.display = 'block';
          document.getElementById('admin-console').style.display = 'none';
          document.getElementById('admin-toolbar').style.display = 'none';
          return;
        }
        const data = await res.json();
        document.getElementById('admin-auth-box').style.display = 'none';
        document.getElementById('admin-console').style.display = 'block';
        document.getElementById('admin-toolbar').style.display = 'flex';

        const m = data.metrics;
        const ret = data.retention || {};
        document.getElementById('admin-metrics').innerHTML = [
          ['Published Articles', m.published_articles],
          ['Pending Review', m.pending_review],
          ['Expired (>7d)', ret.expiredArticles ?? 0],
          ['Active Sources', m.active_sources],
          ['Gemini Tokens Today', m.ai_tokens_today],
          ['Last Run Status', m.last_job_status || 'Never']
        ].map(([k, v]) => '<div class="card"><div class="card-body"><div class="card-cat">' + escapeCell(k) + '</div><div style="font-size:26px;font-weight:800;">' + escapeCell(v) + '</div></div></div>').join('');

        const catSel = document.getElementById('admin-category-select');
        catSel.innerHTML = (data.categories || []).map(c => '<option value="' + escapeCell(c.slug) + '">' + escapeCell(c.name_en) + '</option>').join('');

        const pending = data.pending || [];
        document.getElementById('btn-bulk-approve').style.display = pending.length ? 'inline-flex' : 'none';
        document.getElementById('pending-queue').innerHTML = pending.length
          ? '<table class="editorial-table"><thead><tr><th>Headline</th><th>Reasons</th><th>Actions</th></tr></thead><tbody>' +
            pending.map(a => '<tr><td>' + escapeCell(a.headline) + '</td><td>' + escapeCell(a.review_reasons) + '</td><td data-article="' + escapeCell(a.id) + '" style="white-space:nowrap;"><button class="btn btn-primary btn-sm" data-status="published">Approve</button> <button class="btn btn-sm" data-status="rejected">Reject</button></td></tr>').join('') +
            '</tbody></table>'
          : '<div class="empty-state">No articles awaiting manual review.</div>';

        const recent = data.recentArticles || [];
        document.getElementById('recent-articles-list').innerHTML = recent.length
          ? '<table class="editorial-table"><thead><tr><th>Headline</th><th>Lang</th><th>Status</th><th>Flags</th><th>Actions</th></tr></thead><tbody>' +
            recent.map(a => '<tr><td><a href="' + (a.language === 'hi' ? '/hi' : '') + '/news/' + escapeCell(a.slug) + '" target="_blank" style="text-decoration:underline;">' + escapeCell(a.headline) + '</a></td><td>' + escapeCell(a.language) + '</td><td>' + escapeCell(a.workflow_status) + '</td><td>' + (a.is_breaking ? 'Breaking ' : '') + (a.is_editors_pick ? 'Pick' : '') + '</td><td data-manage="' + escapeCell(a.id) + '" style="white-space:nowrap;"><button class="btn btn-sm" data-toggle-breaking="' + (a.is_breaking ? 0 : 1) + '">' + (a.is_breaking ? 'Unbreak' : 'Breaking') + '</button> <button class="btn btn-sm" data-delete-article="1">Delete</button></td></tr>').join('') +
            '</tbody></table>'
          : '<div class="empty-state">No recent articles.</div>';

        document.getElementById('sources-list').innerHTML = '<table class="editorial-table"><thead><tr><th>Source</th><th>Tier</th><th>Status</th><th>Failures</th><th>Action</th></tr></thead><tbody>' +
          (data.sources || []).map(s => '<tr><td>' + escapeCell(s.name) + '</td><td>' + escapeCell(s.reliability_tier) + '</td><td>' + (s.is_active ? 'Active' : 'Paused') + '</td><td>' + s.failure_count + '</td><td><button class="btn btn-sm" data-source="' + escapeCell(s.id) + '" data-active="' + (s.is_active ? 0 : 1) + '">' + (s.is_active ? 'Pause' : 'Enable') + '</button></td></tr>').join('') +
          '</tbody></table>';

        document.getElementById('automation-logs').innerHTML = '<table class="editorial-table"><thead><tr><th>Started</th><th>Trigger</th><th>Status</th><th>Discovered</th><th>Published</th><th>Pending</th><th>Tokens</th></tr></thead><tbody>' +
          (data.jobs || []).map(j => '<tr><td>' + escapeCell(j.started_at) + '</td><td>' + escapeCell(j.trigger_source) + '</td><td>' + escapeCell(j.status) + '</td><td>' + j.stories_discovered + '</td><td>' + j.stories_published + '</td><td>' + j.stories_pending_review + '</td><td>' + j.ai_tokens_used + '</td></tr>').join('') +
          '</tbody></table>';
      }

      document.getElementById('pending-queue').addEventListener('click', (event) => {
        const button = event.target.closest('button[data-status]');
        if (button) reviewArticle(button.closest('[data-article]').dataset.article, button.dataset.status);
      });
      document.getElementById('recent-articles-list').addEventListener('click', async (event) => {
        const brkBtn = event.target.closest('button[data-toggle-breaking]');
        if (brkBtn) {
          const id = brkBtn.closest('[data-manage]').dataset.manage;
          await fetch('/api/admin/articles/' + id + '/flags', {
            method: 'PATCH', headers: {'Content-Type':'application/json'},
            body: JSON.stringify({ is_breaking: Number(brkBtn.dataset.toggleBreaking) })
          });
          loadAdmin();
        }
        const delBtn = event.target.closest('button[data-delete-article]');
        if (delBtn && confirm('Permanently delete this article?')) {
          const id = delBtn.closest('[data-manage]').dataset.manage;
          await fetch('/api/admin/articles/' + id, { method: 'DELETE' });
          loadAdmin();
        }
      });
      document.getElementById('sources-list').addEventListener('click', (event) => {
        const button = event.target.closest('button[data-source]');
        if (button) toggleSource(button.dataset.source, Number(button.dataset.active));
      });

      async function reviewArticle(id, status) {
        await fetch('/api/admin/articles/' + id + '/status', {
          method: 'POST', headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ workflow_status: status })
        });
        loadAdmin();
      }
      async function toggleSource(id, isActive) {
        await fetch('/api/admin/sources/' + id, {
          method: 'PATCH', headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ is_active: isActive })
        });
        loadAdmin();
      }

      document.getElementById('btn-bulk-approve')?.addEventListener('click', async function(){
        if (!confirm('Approve and publish all pending review articles?')) return;
        const res = await fetch('/api/admin/articles/bulk-approve', { method: 'POST' });
        const d = await res.json();
        showToast('Approved ' + (d.approved || 0) + ' pending articles.');
        loadAdmin();
      });

      document.getElementById('btn-run-cleanup')?.addEventListener('click', async function(){
        const res = await fetch('/api/admin/retention/cleanup', { method: 'POST' });
        const d = await res.json();
        showToast('Retention cleanup complete: deleted ' + (d.articlesDeleted || 0) + ' articles and ' + (d.rawItemsDeleted || 0) + ' raw items older than ' + (d.retentionDays || 7) + ' days.');
        loadAdmin();
      });

      document.getElementById('btn-admin-logout')?.addEventListener('click', async function(){
        await fetch('/api/auth/logout', { method: 'POST' });
        location.reload();
      });

      document.getElementById('admin-login-form')?.addEventListener('submit', async function(e){
        e.preventDefault();
        const fd = new FormData(e.target);
        const res = await fetch('/api/auth/login', {
          method: 'POST', headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ email: fd.get('email'), password: fd.get('password') })
        });
        const data = await res.json();
        if (res.ok) loadAdmin();
        else document.getElementById('admin-login-msg').textContent = data.error || 'Login failed';
      });

      document.getElementById('create-article-form')?.addEventListener('submit', async function(e){
        e.preventDefault();
        const fd = new FormData(e.target);
        const res = await fetch('/api/admin/articles', {
          method: 'POST', headers: {'Content-Type':'application/json'},
          body: JSON.stringify(Object.fromEntries(fd.entries()))
        });
        const data = await res.json();
        document.getElementById('create-article-msg').textContent = res.ok ? 'Saved: ' + data.slug : (data.error || 'Failed');
        if (res.ok) { e.target.reset(); loadAdmin(); }
      });

      document.getElementById('btn-trigger-run')?.addEventListener('click', async function(){
        this.textContent = 'Running...';
        const res = await fetch('/api/admin/automation/trigger', { method: 'POST' });
        const d = await res.json();
        this.textContent = 'Run Ingestion Now';
        showToast('Ingestion finished (' + d.status + '): discovered ' + (d.discovered || 0) + ', published ' + (d.published || 0) + ', cleaned ' + (d.cleanupDeleted || 0));
        loadAdmin();
      });

      document.getElementById('add-source-form')?.addEventListener('submit', async function(e){
        e.preventDefault();
        const fd = new FormData(e.target);
        const res = await fetch('/api/admin/sources', {
          method: 'POST', headers: {'Content-Type':'application/json'},
          body: JSON.stringify(Object.fromEntries(fd.entries()))
        });
        const data = await res.json();
        document.getElementById('add-source-msg').textContent = res.ok ? 'Source added!' : (data.error || 'Failed');
        if (res.ok) { e.target.reset(); loadAdmin(); }
      });

      document.getElementById('r2-upload-form')?.addEventListener('submit', async function(e){
        e.preventDefault();
        const fd = new FormData(e.target);
        const res = await fetch('/api/admin/media/upload', { method: 'POST', body: fd });
        const data = await res.json();
        document.getElementById('r2-upload-msg').textContent = res.ok ? 'Uploaded: ' + data.public_url : (data.error || 'Upload failed');
      });

      document.getElementById('btn-refresh-admin')?.addEventListener('click', loadAdmin);
      loadAdmin();
    </script>
  `;
}

export function renderLegalPageBody(slug: string): { title: string; description: string; html: string } {
  const pages: Record<string, { title: string; description: string; html: string }> = {
    about: {
      title: 'About T4G News',
      description: 'Learn about T4G News (Tools4GenZ News), our editorial mission, ownership, and commitment to verified journalism.',
      html: `<h1>About T4G News</h1>
        <p><strong>T4G News (Tools4GenZ News)</strong> is a digital news and explainer publication operating under the <a href="${BRAND.parentUrl}">Tools4GenZ</a> ecosystem. Our mission is to deliver clear, verified, primary-source reporting and explainers for students, professionals, entrepreneurs, and general readers in India and globally.</p>
        <h2>Ownership & Publisher</h2>
        <p>Published by T4G News — A Tools4GenZ Initiative. <em>[Publisher to fill: Registered legal entity name and official correspondence address before Google News submission.]</em></p>`,
    },
    'editorial-policy': {
      title: 'Editorial Policy',
      description: 'T4G News standards for sourcing, verification, independence, and ethical journalism.',
      html: `<h1>Editorial Policy</h1>
        <p>Every story published on T4G News must rely on verifiable primary sources such as official government releases (PIB, RBI, ISRO), public research institutions, or properly attributed publisher feeds. We never invent quotes, eyewitness accounts, statistics, or journalist identities.</p>
        <p>Sensitive reporting—including political allegations, criminal proceedings, medical or financial claims, communal disputes, and fatality reports—is routed for mandatory human editorial review before publication.</p>`,
    },
    'corrections-policy': {
      title: 'Corrections Policy',
      description: 'How T4G News handles factual errors, updates, and transparent correction notices.',
      html: `<h1>Corrections Policy</h1>
        <p>Accuracy is foundational. When a factual error is identified, we correct the article promptly and record an explicit revision note rather than silently altering material facts. Readers may report errors directly on any article page or via <a href="/contact">Contact Us</a>.</p>`,
    },
    'fact-checking-policy': {
      title: 'Fact-Checking Policy',
      description: 'Verification methodology used by the T4G News desk.',
      html: `<h1>Fact-Checking Policy</h1>
        <p>Claims are cross-checked against primary official records, public filings, and multiple independent reliable sources. AI-generated confidence scores are never used as sole proof of accuracy.</p>`,
    },
    'ai-disclosure': {
      title: 'AI Usage Disclosure',
      description: 'How T4G News uses Google Gemini AI transparently in newsroom workflows.',
      html: `<h1>AI Usage Disclosure</h1>
        <p>T4G News uses Google Gemini AI to assist with news categorization, structured summarization of permitted primary sources, explainer formatting, and English-to-Hindi translation drafts. Every AI-assisted article displays an explicit disclosure banner, cites its primary source URL, and passes automated and editorial safety checks.</p>`,
    },
    'privacy-policy': {
      title: 'Privacy Policy',
      description: 'T4G News privacy practices aligned with India DPDP Act 2023 principles.',
      html: `<h1>Privacy Policy</h1>
        <p>Reading news on T4G News does not require an account. For optional registered users, we store only the email address, display name, bookmarks, and reading preferences necessary to provide the service. Users may export their data or permanently delete their account at any time from the Account Dashboard.</p>
        <p><em>[Publisher to review with qualified legal counsel for full compliance with India's Digital Personal Data Protection Act, 2023.]</em></p>`,
    },
    terms: {
      title: 'Terms and Conditions',
      description: 'Terms of use for T4G News.',
      html: `<h1>Terms and Conditions</h1>
        <p>Content on T4G News is provided for informational and educational purposes and does not constitute legal, medical, or financial advice. Automated scraping or unauthorized republication of original T4G News explainers is prohibited.</p>`,
    },
    'copyright-policy': {
      title: 'Copyright Policy',
      description: 'Copyright respect and takedown procedures on T4G News.',
      html: `<h1>Copyright Policy</h1>
        <p>T4G News respects intellectual property rights. We publish original summaries, explainers, and only original, public-domain, or explicitly author-authorized ebooks and novels. To report a copyright concern, use our <a href="/content-removal">Content Removal Request</a> page.</p>`,
    },
    'content-removal': {
      title: 'Content Removal Request',
      description: 'Submit a copyright or legal content removal request to T4G News.',
      html: `<h1>Content Removal Request</h1>
        <p>To request removal of content under applicable Indian copyright or IT laws, submit the URL, ownership proof, and contact details via our <a href="/contact">Contact / Removal Form</a> or email ${BRAND.grievanceEmail}.</p>`,
    },
    'advertising-disclosure': {
      title: 'Advertising & Sponsorship Disclosure',
      description: 'How advertising and sponsored content are separated from editorial journalism.',
      html: `<h1>Advertising Disclosure</h1>
        <p>Editorial decisions at T4G News are independent of advertising. Any sponsored article or partner placement is clearly labeled as "Sponsored".</p>`,
    },
    'affiliate-disclosure': {
      title: 'Affiliate Disclosure',
      description: 'Disclosure of affiliate links when used on T4G News.',
      html: `<h1>Affiliate Disclosure</h1>
        <p>Where T4G News includes affiliate links to books, software, or educational tools, those links are clearly disclosed and do not influence editorial coverage.</p>`,
    },
    grievance: {
      title: 'Grievance Redressal Officer',
      description: 'Grievance redressal mechanism under India IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021.',
      html: `<h1>Grievance Redressal</h1>
        <p>In accordance with India's Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, readers may submit grievances regarding published content:</p>
        <ul>
          <li><strong>Grievance Officer:</strong> [Publisher to fill: Full Name]</li>
          <li><strong>Email:</strong> ${BRAND.grievanceEmail}</li>
          <li><strong>Address:</strong> [Publisher to fill: Official Indian Office Address]</li>
          <li><strong>Acknowledgement Timeline:</strong> Within 24 hours; resolution target within 15 days.</li>
        </ul>`,
    },
    contact: {
      title: 'Contact Us',
      description: 'Get in touch with the T4G News editorial desk.',
      html: `<h1>Contact T4G News</h1>
        <p>Reach our editorial team at <strong>${BRAND.contactEmail}</strong> or submit the form below.</p>
        <form id="contact-form" class="card" style="padding:20px;display:grid;gap:12px;max-width:560px;">
          <select class="select" name="submission_type">
            <option value="contact">General Inquiry</option>
            <option value="correction">Editorial Correction</option>
            <option value="grievance">Formal Grievance</option>
            <option value="copyright_removal">Copyright / Removal Request</option>
          </select>
          <input class="input" name="name" required placeholder="Your Name" />
          <input class="input" type="email" name="email" required placeholder="Your Email" />
          <input class="input" name="subject" required placeholder="Subject" />
          <textarea class="textarea" name="message" rows="4" required placeholder="Message..."></textarea>
          <button class="btn btn-primary" type="submit" style="width:fit-content;">Send Message</button>
          <div id="contact-msg" style="font-size:14px;"></div>
        </form>
        <script>
          document.getElementById('contact-form')?.addEventListener('submit', async function(e){
            e.preventDefault();
            const fd = new FormData(e.target);
            const res = await fetch('/api/contact', {
              method: 'POST', headers: {'Content-Type':'application/json'},
              body: JSON.stringify(Object.fromEntries(fd.entries()))
            });
            document.getElementById('contact-msg').textContent = res.ok ? 'Message received. Thank you.' : 'Submission failed.';
            if (res.ok) e.target.reset();
          });
        </script>`,
    },
  };
  return pages[slug] || pages.about!;
}
