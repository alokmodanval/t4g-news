import {
  createConfiguredAIProvider,
  processNewsWithGemini,
  translateArticleToHindiWithGemini,
} from '@t4g/ai';
import {
  acquireJobLock,
  getActiveCategories,
  getActiveNewsSources,
  getAllStatesWithCities,
  getDailyAiTokensUsed,
  getSystemSetting,
  insertBroadcastNotification,
  pruneOldNewsData,
  releaseJobLock,
  upsertParliamentBill,
} from '@t4g/database';
import { calculateTrendingScore, evaluateEditorialGate } from '@t4g/editorial';
import { fetchLiveGoogleNewsWire, fetchPermittedSource, isNonNewsEvergreenUrl, titleTokenSimilarity } from '@t4g/news-ingestion';
import { randomTokenHex, sha256Hex } from '@t4g/security';
import { pingIndexNow } from '@t4g/seo';
import { BRAND, estimateReadingTime, slugify } from '@t4g/shared';
import type { CityRecord, Env, StateRecord } from '@t4g/shared';

export interface PipelineSummary {
  jobId: string;
  status: 'completed' | 'partial' | 'failed' | 'skipped_locked';
  discovered: number;
  published: number;
  pendingReview: number;
  rejected: number;
  tokensUsed: number;
  macroSynced: number;
  cleanupDeleted?: number;
  durationMs: number;
  note?: string;
}

/**
 * Selects up to `limit` items using round-robin across `source_id` so a single
 * high-volume RSS feed cannot monopolize the publishing queue.
 */
export function selectDiverseQueueItems<T extends { source_id: string }>(items: T[], limit: number): T[] {
  if (limit <= 0 || items.length === 0) return [];
  const buckets = new Map<string, T[]>();
  for (const item of items) {
    const list = buckets.get(item.source_id);
    if (list) list.push(item);
    else buckets.set(item.source_id, [item]);
  }
  const queues = Array.from(buckets.values());
  const selected: T[] = [];
  let idx = 0;
  while (selected.length < limit && queues.some((q) => q.length > 0)) {
    const q = queues[idx % queues.length]!;
    const next = q.shift();
    if (next) selected.push(next);
    idx++;
  }
  return selected;
}

/**
 * Prioritizes items whose target category currently has the fewest published articles
 * (0-count categories first), round-robin across sources so no category stays empty.
 */
export function selectCategoryStarvedQueue<
  T extends { source_id: string; default_category_slug?: string | null }
>(items: T[], categoryCounts: Record<string, number>, limit: number): T[] {
  if (limit <= 0 || items.length === 0) return [];
  const buckets = new Map<string, T[]>();
  for (const item of items) {
    const key = item.source_id;
    const list = buckets.get(key);
    if (list) list.push(item);
    else buckets.set(key, [item]);
  }
  const sortedBuckets = Array.from(buckets.values()).sort((a, b) => {
    const catA = a[0]?.default_category_slug || 'india';
    const catB = b[0]?.default_category_slug || 'india';
    return (categoryCounts[catA] ?? 0) - (categoryCounts[catB] ?? 0);
  });

  const selected: T[] = [];
  let idx = 0;
  while (selected.length < limit && sortedBuckets.some((q) => q.length > 0)) {
    const q = sortedBuckets[idx % sortedBuckets.length]!;
    const next = q.shift();
    if (next) selected.push(next);
    idx++;
  }
  return selected;
}

export function detectStateAndCity(
  text: string,
  statesWithCities: Array<StateRecord & { cities: CityRecord[] }>,
  aiStateSlug?: string,
  aiCitySlug?: string
): { stateSlug: string | null; citySlug: string | null } {
  const lower = text.toLowerCase();

  // First honor AI-identified slugs if valid
  if (aiStateSlug) {
    const st = statesWithCities.find((s) => s.slug === aiStateSlug);
    if (st) {
      const ct = aiCitySlug ? st.cities.find((c) => c.slug === aiCitySlug) : undefined;
      return { stateSlug: st.slug, citySlug: ct?.slug ?? null };
    }
  }

  // Deterministic city match first (city implies its state)
  for (const st of statesWithCities) {
    for (const city of st.cities) {
      if (city.name_en.length >= 4) {
        const escaped = city.name_en.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`\\b${escaped}\\b`, 'i').test(lower)) {
          return { stateSlug: st.slug, citySlug: city.slug };
        }
      }
    }
  }

  // Fallback to state name match
  for (const st of statesWithCities) {
    const cleanName = st.name_en.replace(/\s*\([^)]*\)/g, '').trim().toLowerCase();
    if (cleanName.length >= 3) {
      const escaped = cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escaped}\\b`, 'i').test(lower)) {
        return { stateSlug: st.slug, citySlug: null };
      }
    }
  }

  return { stateSlug: null, citySlug: null };
}

export function detectParliamentHouse(
  text: string,
  aiHouse?: string | null
): 'lok_sabha' | 'rajya_sabha' | 'both' | 'bill' | null {
  if (aiHouse === 'lok_sabha' || aiHouse === 'rajya_sabha' || aiHouse === 'both' || aiHouse === 'bill') {
    return aiHouse;
  }
  const hasLS = /\blok\s+sabha\b|लोकसभा/i.test(text);
  const hasRS = /\brajya\s+sabha\b|राज्यसभा/i.test(text);
  const hasBill = /\b(bill|amendment bill|vidheyak|ordinance)\b|विधेयक/i.test(text);
  if (hasLS && hasRS) return 'both';
  if (hasLS) return 'lok_sabha';
  if (hasRS) return 'rajya_sabha';
  if (hasBill && /\bparliament\b|sansad|संसद/i.test(text)) return 'bill';
  return null;
}

const WORLD_BANK_INDICATORS = [
  {
    key: 'india_gdp_growth',
    code: 'NY.GDP.MKTP.KD.ZG',
    labelEn: 'India GDP Growth (Annual)',
    labelHi: 'भारत GDP विकास दर (वार्षिक)',
    format: (v: number) => `${v.toFixed(1)}%`,
  },
  {
    key: 'india_gdp_usd',
    code: 'NY.GDP.MKTP.CD',
    labelEn: 'India GDP (Current USD)',
    labelHi: 'भारत GDP (वर्तमान USD)',
    format: (v: number) => `$${(v / 1e12).toFixed(2)}T`,
  },
  {
    key: 'india_cpi_inflation',
    code: 'FP.CPI.TOTL.ZG',
    labelEn: 'India CPI Inflation',
    labelHi: 'भारत CPI महंगाई दर',
    format: (v: number) => `${v.toFixed(1)}%`,
  },
];

/**
 * Syncs official India macroeconomic indicators from the free, public World Bank Open Data API.
 * Never fabricates figures; only stores official responses with source URL and exact data year.
 */
export async function syncIndiaMacroIndicators(db: D1Database): Promise<number> {
  let synced = 0;
  for (const ind of WORLD_BANK_INDICATORS) {
    try {
      const apiUrl = `https://api.worldbank.org/v2/country/IND/indicator/${ind.code}?format=json&mrnev=1`;
      const res = await fetch(apiUrl, {
        headers: { 'User-Agent': 'T4GNewsBot/1.0 (+https://t4gnews.tools4genz.com)' },
      });
      if (!res.ok) continue;
      const payload = (await res.json()) as [unknown, Array<{ value?: number | null; date?: string }>];
      const latest = payload?.[1]?.[0];
      if (typeof latest?.value !== 'number' || !latest.date) continue;

      await db
        .prepare(
          `INSERT INTO macro_indicators (indicator_key, country_code, label_en, label_hi, value_text, data_year, source_name, source_url, updated_at)
           VALUES (?, 'IND', ?, ?, ?, ?, 'World Bank Open Data', ?, datetime('now'))
           ON CONFLICT(indicator_key) DO UPDATE SET
             value_text = excluded.value_text,
             data_year = excluded.data_year,
             updated_at = datetime('now')`
        )
        .bind(
          ind.key,
          ind.labelEn,
          ind.labelHi,
          ind.format(latest.value),
          String(latest.date),
          `https://data.worldbank.org/indicator/${ind.code}?locations=IN`
        )
        .run();
      synced++;
    } catch {
      // Non-fatal: skip indicator if upstream World Bank API is temporarily unreachable
    }
  }
  return synced;
}

export async function runHalfHourlyNewsPipeline(
  env: Env,
  triggerSource: 'cron' | 'manual' | 'retry' = 'cron'
): Promise<PipelineSummary> {
  const startedMs = Date.now();
  const jobId = `job_${randomTokenHex(8)}`;
  const lockName = 'half_hourly_news_pipeline';

  const automationEnabled = await getSystemSetting(env.DB, 'automation_enabled', 'true');
  if (automationEnabled !== 'true' && triggerSource === 'cron') {
    return {
      jobId,
      status: 'skipped_locked',
      discovered: 0,
      published: 0,
      pendingReview: 0,
      rejected: 0,
      tokensUsed: 0,
      macroSynced: 0,
      cleanupDeleted: 0,
      durationMs: Date.now() - startedMs,
      note: 'Automation paused via system_settings',
    };
  }

  const lockAcquired = await acquireJobLock(env.DB, lockName, jobId, 960);
  if (!lockAcquired) {
    await env.DB.prepare(
      `INSERT INTO automation_jobs (id, job_type, trigger_source, status, finished_at)
       VALUES (?, 'half_hourly_ingestion', ?, 'skipped_locked', datetime('now'))`
    )
      .bind(jobId, triggerSource)
      .run();
    return {
      jobId,
      status: 'skipped_locked',
      discovered: 0,
      published: 0,
      pendingReview: 0,
      rejected: 0,
      tokensUsed: 0,
      macroSynced: 0,
      cleanupDeleted: 0,
      durationMs: Date.now() - startedMs,
      note: 'Another pipeline instance holds the distributed lock',
    };
  }

  await env.DB.prepare(
    `INSERT INTO automation_jobs (id, job_type, trigger_source, status)
     VALUES (?, 'half_hourly_ingestion', ?, 'running')`
  )
    .bind(jobId, triggerSource)
    .run();

  let discovered = 0;
  let published = 0;
  let pendingReview = 0;
  let rejected = 0;
  let processingFailures = 0;
  let tokensUsed = 0;
  let macroSynced = 0;
  let cleanupDeleted = 0;
  const newlyPublishedUrls: string[] = [];

  try {
    // Step 0: Automatic 7-day retention cleanup + expire stale breaking news flags (>12h)
    const retentionDays = Math.max(
      1,
      parseInt(await getSystemSetting(env.DB, 'article_retention_days', '7'), 10) || 7
    );
    const cleanup = await pruneOldNewsData(env.DB, retentionDays);
    cleanupDeleted = cleanup.articlesDeleted + cleanup.rawItemsDeleted;
    await env.DB.prepare(
      "UPDATE articles SET is_breaking = 0 WHERE is_breaking = 1 AND COALESCE(published_at, created_at) < datetime('now', '-12 hours')"
    ).run();

    // Refresh official India GDP & Macro Pulse indicators
    macroSynced = await syncIndiaMacroIndicators(env.DB);

    const categories = await getActiveCategories(env.DB);
    const categoryMap = new Map(categories.map((c) => [c.slug, c.id]));
    const allowedCategories = categories.map((c) => c.slug);

    const maxPerRun = parseInt(
      await getSystemSetting(
        env.DB,
        'max_articles_per_run',
        await getSystemSetting(env.DB, 'max_articles_per_hour', env.AI_MAX_ARTICLES_PER_HOUR || '8')
      ),
      10
    );
    const dailyBudget = parseInt(
      await getSystemSetting(env.DB, 'daily_token_budget', env.AI_DAILY_TOKEN_BUDGET || '500000'),
      10
    );
    const autoTranslateHi = (await getSystemSetting(env.DB, 'auto_translate_hindi', 'true')) === 'true';

    const statesWithCities = await getAllStatesWithCities(env.DB, 'en');

    // Step 1A: Collect from permitted active multi-region sources (respecting rate_limit_minutes on cron)
    const sources = await getActiveNewsSources(env.DB);
    const recentTitles =
      (
        await env.DB.prepare("SELECT headline FROM articles WHERE created_at >= datetime('now', '-48 hours') LIMIT 200").all<{
          headline: string;
        }>()
      ).results?.map((r) => r.headline) ?? [];

    for (const source of sources) {
      if (triggerSource === 'cron' && source.last_fetched_at) {
        const lastFetchedMs = new Date(source.last_fetched_at + (source.last_fetched_at.endsWith('Z') ? '' : 'Z')).getTime();
        const intervalMs = Math.max(25, Math.min(240, source.rate_limit_minutes || 30)) * 60 * 1000;
        if (!Number.isNaN(lastFetchedMs) && Date.now() - lastFetchedMs < intervalMs - 120000) {
          continue;
        }
      }

      try {
        const fetched = await fetchPermittedSource(source);
        await env.DB.prepare(
          `UPDATE news_sources
           SET etag = ?, last_modified = ?, last_fetched_at = datetime('now'),
               last_success_at = datetime('now'), failure_count = 0, updated_at = datetime('now')
           WHERE id = ?`
        )
          .bind(fetched.etag, fetched.lastModified, source.id)
          .run();

        if (fetched.notModified) continue;

        for (const item of fetched.items) {
          if (isNonNewsEvergreenUrl(item.canonicalUrl)) continue;

          const ageMs = Date.now() - new Date(item.publishedAt).getTime();
          if (ageMs > 72 * 3600 * 1000) continue;

          if (recentTitles.some((t) => titleTokenSimilarity(t, item.title) >= 0.72)) continue;

          const rawId = `raw_${randomTokenHex(8)}`;
          const ins = await env.DB.prepare(
            `INSERT OR IGNORE INTO raw_news_items
             (id, source_id, external_guid, canonical_url, title, summary, content_snippet, image_url, published_at, content_hash, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'validated')`
          )
            .bind(
              rawId,
              source.id,
              item.externalGuid,
              item.canonicalUrl,
              item.title,
              item.summary,
              item.contentSnippet,
              item.imageUrl,
              item.publishedAt,
              item.contentHash
            )
            .run();

          if ((ins.meta?.changes ?? 0) > 0) {
            discovered++;
            recentTitles.push(item.title);
          }
        }
      } catch (sourceErr) {
        await env.DB.prepare(
          `UPDATE news_sources
           SET failure_count = failure_count + 1, last_fetched_at = datetime('now'), updated_at = datetime('now')
           WHERE id = ?`
        )
          .bind(source.id)
          .run();
        console.error(`Source ${source.id} failed:`, sourceErr);
      }
    }

    // Step 1B: Rotating Indian State & City ingestion (2 least-recently-fetched states per run -> all 36 states/UTs stay fresh)
    try {
      const statesToSync =
        (
          await env.DB.prepare(
            "SELECT * FROM states WHERE is_active = 1 ORDER BY COALESCE(last_fetched_at, '1970-01-01') ASC, display_order ASC LIMIT 2"
          ).all<StateRecord>()
        ).results ?? [];

      for (const st of statesToSync) {
        const cleanSt = st.name_en.replace(/\s*\([^)]*\)/g, '').trim();
        const query = `${cleanSt} ${st.capital_en} news`;
        const stateItems = await fetchLiveGoogleNewsWire(query, 'en', 4);
        for (const sItem of stateItems) {
          if (recentTitles.some((t) => titleTokenSimilarity(t, sItem.title) >= 0.72)) continue;
          const hash = await sha256Hex(`${sItem.url}|${sItem.title.toLowerCase()}`);
          const rawId = `raw_${randomTokenHex(8)}`;
          const ins = await env.DB.prepare(
            `INSERT OR IGNORE INTO raw_news_items
             (id, source_id, external_guid, canonical_url, title, summary, content_snippet, image_url, published_at, content_hash, status)
             VALUES (?, 'src-india-states', ?, ?, ?, ?, ?, ?, ?, ?, 'validated')`
          )
            .bind(rawId, sItem.url, sItem.url, sItem.title, sItem.summary, sItem.summary, sItem.imageUrl, sItem.publishedAt, hash)
            .run();
          if ((ins.meta?.changes ?? 0) > 0) {
            discovered++;
            recentTitles.push(sItem.title);
          }
        }
        await env.DB.prepare("UPDATE states SET last_fetched_at = datetime('now') WHERE id = ?").bind(st.id).run();
      }
    } catch (stateErr) {
      console.error('State rotation non-fatal error:', stateErr);
    }

    // Step 2: Process pending validated items using Gemini Primary (+ Groq automatic failover)
    const aiProvider = createConfiguredAIProvider({
      GEMINI_API_KEY: env.GEMINI_API_KEY,
      GEMINI_MODEL: await getSystemSetting(env.DB, 'ai_model', env.GEMINI_MODEL || 'gemini-3.1-flash-lite'),
      GEMINI_FALLBACK_MODEL: await getSystemSetting(env.DB, 'ai_fallback_model', env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite'),
      GROQ_API_KEY: env.GROQ_API_KEY,
      GROQ_MODEL: env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    });

    if (!aiProvider) {
      await finishJob(
        env.DB,
        jobId,
        'partial',
        discovered,
        rejected,
        published,
        pendingReview,
        tokensUsed,
        startedMs,
        'No AI API key configured; items queued safely',
        { cleanup }
      );
      return {
        jobId,
        status: 'partial',
        discovered,
        published,
        pendingReview,
        rejected,
        tokensUsed,
        macroSynced,
        cleanupDeleted,
        durationMs: Date.now() - startedMs,
        note: 'Set GEMINI_API_KEY (and optional GROQ_API_KEY) to process queued stories',
      };
    }

    const usedToday = await getDailyAiTokensUsed(env.DB);
    if (usedToday >= dailyBudget) {
      await finishJob(env.DB, jobId, 'partial', discovered, rejected, published, pendingReview, tokensUsed, startedMs, 'Daily AI token budget reached', { cleanup });
      return {
        jobId,
        status: 'partial',
        discovered,
        published,
        pendingReview,
        rejected,
        tokensUsed,
        macroSynced,
        cleanupDeleted,
        durationMs: Date.now() - startedMs,
        note: 'Daily token budget exhausted',
      };
    }

    const maxPerDay = Number(await getSystemSetting(env.DB, 'max_articles_per_day', env.AI_MAX_ARTICLES_PER_DAY || '120'));
    const today = await env.DB.prepare(
      "SELECT COUNT(*) AS count FROM articles WHERE is_ai_assisted = 1 AND language = 'en' AND date(created_at) = date('now')"
    ).first<{ count: number }>();
    const remaining = Math.max(0, maxPerDay - (today?.count ?? 0));
    const runCap = Math.min(maxPerRun, remaining);

    type RawQueueRow = {
      id: string;
      source_id: string;
      canonical_url: string;
      title: string;
      summary: string;
      content_snippet: string;
      image_url: string | null;
      published_at: string;
      content_hash: string;
      source_name: string;
      default_category_slug: string | null;
      reliability_tier: 'official' | 'high' | 'standard';
      requires_manual_review: number;
    };

    const catCountRows =
      (
        await env.DB.prepare(
          `SELECT c.slug, COUNT(a.id) AS cnt
           FROM categories c
           LEFT JOIN articles a ON a.category_id = c.id AND a.workflow_status = 'published' AND a.language = 'en'
           GROUP BY c.id`
        ).all<{ slug: string; cnt: number }>()
      ).results ?? [];
    const categoryCounts: Record<string, number> = {};
    for (const r of catCountRows) categoryCounts[r.slug] = r.cnt;

    const candidateRows =
      runCap > 0
        ? (
            await env.DB.prepare(
              `SELECT r.*, s.name AS source_name, s.default_category_slug, s.reliability_tier, s.requires_manual_review
               FROM raw_news_items r
               JOIN news_sources s ON s.id = r.source_id
               WHERE r.status = 'validated' AND (s.is_active = 1 OR s.id = 'src-india-states')
               ORDER BY r.published_at DESC
               LIMIT 160`
            ).all<RawQueueRow>()
          ).results ?? []
        : [];

    const queue = selectCategoryStarvedQueue(
      candidateRows.filter((row) => !isNonNewsEvergreenUrl(row.canonical_url)),
      categoryCounts,
      runCap
    );

    const siteUrl = env.SITE_URL || BRAND.siteUrl;

    const processSingleItem = async (item: RawQueueRow) => {
      try {
        await env.DB.prepare("UPDATE raw_news_items SET status = 'processing' WHERE id = ?").bind(item.id).run();

        const { article, meta } = await processNewsWithGemini(aiProvider, {
          sourceName: item.source_name,
          sourceUrl: item.canonical_url,
          title: item.title,
          snippet: item.content_snippet || item.summary,
          publishedAt: item.published_at,
          allowedCategories,
          preferredCategorySlug: item.default_category_slug,
        });

        tokensUsed += meta.totalTokens;
        await env.DB.prepare(
          `INSERT INTO ai_usage (provider, model, task_type, prompt_tokens, completion_tokens, total_tokens, latency_ms, success)
           VALUES (?, ?, 'news_processing', ?, ?, ?, ?, 1)`
        )
          .bind(meta.provider, meta.model, meta.promptTokens, meta.completionTokens, meta.totalTokens, meta.latencyMs)
          .run();

        const gate = evaluateEditorialGate({
          headline: article.headline,
          summary: article.summary,
          bodyText: article.bodyHtml,
          sourceRequiresManualReview: item.requires_manual_review === 1,
          sourceReliabilityTier: item.reliability_tier,
          clusterSourceCount: 1,
          aiSuggestedReviewReasons: article.reviewReasons,
        });

        if (gate.decision === 'rejected') {
          rejected++;
          await env.DB.prepare("UPDATE raw_news_items SET status = 'rejected', rejection_reason = ? WHERE id = ?")
            .bind(gate.reasons.join('; '), item.id)
            .run();
          return;
        }

        const articleId = `art_${randomTokenHex(8)}`;
        const uniqueSlug = `${article.slug}-${articleId.slice(-5)}`;
        const categoryId = categoryMap.get(article.categorySlug) ?? 1;
        const dedupHash = await sha256Hex(`en|${item.canonical_url}`);
        const nowIso = new Date().toISOString();
        const trendScore = calculateTrendingScore({ views: 1, publishedAtIso: nowIso });

        const combinedText = `${article.headline} ${article.summary} ${item.title}`;
        const geo = detectStateAndCity(combinedText, statesWithCities, article.stateSlug, article.citySlug);
        const parliamentHouse = detectParliamentHouse(combinedText, article.parliamentHouse);

        const sourceAgeMs = Date.now() - new Date(item.published_at).getTime();
        const isBreaking =
          gate.decision === 'published' &&
          article.articleType === 'news' &&
          !Number.isNaN(sourceAgeMs) &&
          sourceAgeMs >= 0 &&
          sourceAgeMs <= 4 * 3600 * 1000 &&
          (item.reliability_tier === 'official' || item.reliability_tier === 'high')
            ? 1
            : 0;
        const isEditorsPick =
          gate.decision === 'published' &&
          (article.articleType === 'explainer' ||
            article.articleType === 'analysis' ||
            (article.keyTakeaways.length >= 3 && article.faq.length >= 2))
            ? 1
            : 0;

        await env.DB.prepare(
          `INSERT INTO articles (
            id, slug, language, headline, subheading, summary, key_takeaways, body_html,
            background_context, why_it_matters, timeline_json, entities_json, faq_json,
            article_type, category_id, author_id, featured_image_url, featured_image_alt,
            featured_image_credit, reading_time_minutes, seo_title, meta_description,
            workflow_status, verification_status, review_reasons, is_ai_assisted,
            is_breaking, is_editors_pick, state_slug, city_slug, parliament_house,
            source_published_at, published_at, trending_score, dedup_hash
          ) VALUES (?, ?, 'en', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 't4g-editorial-desk', ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            articleId,
            uniqueSlug,
            article.headline,
            article.subheading,
            article.summary,
            JSON.stringify(article.keyTakeaways),
            article.bodyHtml,
            article.backgroundContext,
            article.whyItMatters,
            JSON.stringify(article.timeline),
            JSON.stringify(article.entities),
            JSON.stringify(article.faq),
            article.articleType,
            categoryId,
            item.image_url,
            article.headline,
            `Source: ${item.source_name}`,
            estimateReadingTime(article.bodyHtml),
            article.seoTitle,
            article.metaDescription,
            gate.decision,
            gate.verificationStatus,
            JSON.stringify(gate.reasons),
            isBreaking,
            isEditorsPick,
            geo.stateSlug,
            geo.citySlug,
            parliamentHouse,
            item.published_at,
            gate.decision === 'published' ? nowIso : null,
            trendScore,
            dedupHash
          )
          .run();

        for (const tagSlug of article.tags.slice(0, 5)) {
          await env.DB.prepare('INSERT OR IGNORE INTO tags (slug, name) VALUES (?, ?)').bind(tagSlug, tagSlug.replace(/-/g, ' ')).run();
          const tRow = await env.DB.prepare('SELECT id FROM tags WHERE slug = ?').bind(tagSlug).first<{ id: number }>();
          if (tRow?.id) {
            await env.DB.prepare('INSERT OR IGNORE INTO article_tags (article_id, tag_id) VALUES (?, ?)').bind(articleId, tRow.id).run();
          }
        }

        await env.DB.prepare(
          `INSERT INTO article_sources (article_id, source_id, source_name, source_url, source_published_at)
           VALUES (?, ?, ?, ?, ?)`
        )
          .bind(articleId, item.source_id, item.source_name, item.canonical_url, item.published_at)
          .run();

        await env.DB.prepare("UPDATE raw_news_items SET status = 'processed' WHERE id = ?").bind(item.id).run();

        if (gate.decision === 'published') {
          published++;
          newlyPublishedUrls.push(`${siteUrl}/news/${uniqueSlug}`);
          const shouldNotify = isBreaking === 1 || published <= 2;

          if (shouldNotify) {
            await insertBroadcastNotification(env.DB, {
              id: `ntf_${randomTokenHex(6)}`,
              title: isBreaking ? `BREAKING: ${article.headline}` : article.headline,
              body: article.summary,
              targetUrl: `/news/${uniqueSlug}`,
              language: 'en',
              categorySlug: article.categorySlug,
              isBreaking,
            });
          }

          let hiTitleForBill = '';
          let hiSummaryForBill = '';

          if (autoTranslateHi && usedToday + tokensUsed < dailyBudget) {
            try {
              const { translation, meta: trMeta } = await translateArticleToHindiWithGemini(aiProvider, article);
              tokensUsed += trMeta.totalTokens;
              hiTitleForBill = translation.headline;
              hiSummaryForBill = translation.summary;
              await env.DB.prepare(
                `INSERT INTO ai_usage (provider, model, task_type, prompt_tokens, completion_tokens, total_tokens, latency_ms, success)
                 VALUES (?, ?, 'hindi_translation', ?, ?, ?, ?, 1)`
              ).bind(trMeta.provider, trMeta.model, trMeta.promptTokens, trMeta.completionTokens, trMeta.totalTokens, trMeta.latencyMs).run();
              const hiId = `art_${randomTokenHex(8)}`;
              const hiDedup = await sha256Hex(`hi|${item.canonical_url}`);
              await env.DB.prepare(
                `INSERT INTO articles (
                  id, slug, language, headline, subheading, summary, key_takeaways, body_html,
                  background_context, why_it_matters, article_type, category_id, author_id,
                  featured_image_url, featured_image_alt, featured_image_credit, reading_time_minutes,
                  seo_title, meta_description, workflow_status, verification_status, is_ai_assisted,
                  is_breaking, is_editors_pick, state_slug, city_slug, parliament_house,
                  source_published_at, published_at, trending_score, dedup_hash
                ) VALUES (?, ?, 'hi', ?, ?, ?, ?, ?, ?, ?, ?, ?, 't4g-editorial-desk', ?, ?, ?, ?, ?, ?, 'published', ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
              )
                .bind(
                  hiId,
                  `${uniqueSlug}-hi`,
                  translation.headline,
                  translation.subheading || '',
                  translation.summary,
                  JSON.stringify(translation.keyTakeaways || []),
                  translation.bodyHtml,
                  translation.backgroundContext || '',
                  translation.whyItMatters || '',
                  article.articleType,
                  categoryId,
                  item.image_url,
                  translation.headline,
                  `Source: ${item.source_name}`,
                  estimateReadingTime(translation.bodyHtml),
                  translation.seoTitle || translation.headline.slice(0, 68),
                  translation.metaDescription || translation.summary.slice(0, 155),
                  gate.verificationStatus,
                  isBreaking,
                  isEditorsPick,
                  geo.stateSlug,
                  geo.citySlug,
                  parliamentHouse,
                  item.published_at,
                  nowIso,
                  trendScore,
                  hiDedup
                )
                .run();

              await env.DB.prepare(
                `INSERT OR IGNORE INTO article_translations (source_article_id, translated_article_id, language, quality_status)
                 VALUES (?, ?, 'hi', 'approved')`
              )
                .bind(articleId, hiId)
                .run();

              newlyPublishedUrls.push(`${siteUrl}/hi/news/${uniqueSlug}-hi`);

              if (shouldNotify) {
                await insertBroadcastNotification(env.DB, {
                  id: `ntf_${randomTokenHex(6)}`,
                  title: isBreaking ? `ब्रेकिंग: ${translation.headline}` : translation.headline,
                  body: translation.summary,
                  targetUrl: `/hi/news/${uniqueSlug}-hi`,
                  language: 'hi',
                  categorySlug: article.categorySlug,
                  isBreaking,
                });
              }
            } catch (trErr) {
              console.error('Hindi translation skipped:', trErr);
            }
          }

          if (article.billInfo) {
            await upsertParliamentBill(env.DB, {
              id: `bill_${randomTokenHex(6)}`,
              slug: slugify(article.billInfo.title),
              titleEn: article.billInfo.title,
              titleHi: hiTitleForBill,
              house: article.billInfo.house,
              billStage: article.billInfo.stage,
              ministry: article.billInfo.ministry,
              summaryEn: article.billInfo.summary,
              summaryHi: hiSummaryForBill,
              sourceName: item.source_name,
              sourceUrl: item.canonical_url,
            });
          }
        } else {
          pendingReview++;
        }
      } catch (itemErr) {
        processingFailures++;
        const msg = itemErr instanceof Error ? itemErr.message : String(itemErr);
        await env.DB.prepare("UPDATE raw_news_items SET status = 'failed', rejection_reason = ? WHERE id = ?")
          .bind(msg.slice(0, 300), item.id)
          .run();
        await env.DB.prepare(
          `INSERT INTO failed_jobs (id, job_type, payload_json, error_message, next_retry_at)
           VALUES (?, 'process_raw_item', ?, ?, datetime('now', '+30 minutes'))`
        )
          .bind(`fail_${randomTokenHex(6)}`, JSON.stringify({ raw_item_id: item.id }), msg.slice(0, 500))
          .run();
      }
    };

    for (let i = 0; i < queue.length; i += 3) {
      if (usedToday + tokensUsed >= dailyBudget) break;
      const batch = queue.slice(i, i + 3);
      await Promise.allSettled(batch.map((item) => processSingleItem(item)));
    }

    if (published > 0 && env.CACHE) {
      await Promise.allSettled([
        env.CACHE.delete('page:home:en'),
        env.CACHE.delete('page:home:hi'),
        env.CACHE.delete('rss:main'),
        env.CACHE.delete('sitemap:news'),
      ]);
      if (env.INDEXNOW_KEY) {
        await pingIndexNow(newlyPublishedUrls, env.INDEXNOW_KEY, siteUrl).catch(() => false);
      }
    }

    const status = processingFailures ? 'partial' : 'completed';
    const note = processingFailures ? `${processingFailures} queued items failed processing` : undefined;
    await finishJob(env.DB, jobId, status, discovered, rejected, published, pendingReview, tokensUsed, startedMs, note, { cleanup });
    return {
      jobId,
      status,
      note,
      discovered,
      published,
      pendingReview,
      rejected,
      tokensUsed,
      macroSynced,
      cleanupDeleted,
      durationMs: Date.now() - startedMs,
    };
  } catch (fatal) {
    const msg = fatal instanceof Error ? fatal.message : String(fatal);
    await finishJob(env.DB, jobId, 'failed', discovered, rejected, published, pendingReview, tokensUsed, startedMs, msg);
    return {
      jobId,
      status: 'failed',
      discovered,
      published,
      pendingReview,
      rejected,
      tokensUsed,
      macroSynced,
      cleanupDeleted,
      durationMs: Date.now() - startedMs,
      note: msg,
    };
  } finally {
    await releaseJobLock(env.DB, lockName, jobId);
  }
}

export const runHourlyNewsPipeline = runHalfHourlyNewsPipeline;

async function finishJob(
  db: D1Database,
  jobId: string,
  status: string,
  discovered: number,
  rejected: number,
  published: number,
  pendingReview: number,
  tokensUsed: number,
  startedMs: number,
  errorMessage?: string,
  metadata?: Record<string, unknown>
) {
  await db
    .prepare(
      `UPDATE automation_jobs
       SET status = ?, stories_discovered = ?, stories_rejected = ?, stories_published = ?,
           stories_pending_review = ?, ai_tokens_used = ?, duration_ms = ?, error_message = ?,
           metadata_json = ?, finished_at = datetime('now')
       WHERE id = ?`
    )
    .bind(
      status,
      discovered,
      rejected,
      published,
      pendingReview,
      tokensUsed,
      Date.now() - startedMs,
      errorMessage ?? null,
      JSON.stringify(metadata ?? {}),
      jobId
    )
    .run();
}

export async function runWatchdogCheck(env: Env): Promise<{ healthy: boolean; message: string }> {
  const row = await env.DB.prepare(
    `SELECT started_at, status FROM automation_jobs
     WHERE job_type IN ('half_hourly_ingestion', 'hourly_ingestion') AND status IN ('completed', 'partial')
     ORDER BY started_at DESC LIMIT 1`
  ).first<{ started_at: string; status: string }>();

  const maxStaleMs = 90 * 60 * 1000;
  const lastMs = row?.started_at ? new Date(row.started_at + (row.started_at.endsWith('Z') ? '' : 'Z')).getTime() : 0;
  const stale = !row || Date.now() - lastMs > maxStaleMs;

  if (stale) {
    const message = `[T4G News Alert] No successful half-hourly ingestion run in >90 minutes. Last run: ${row?.started_at || 'never'}.`;
    if (env.ALERT_WEBHOOK_URL) {
      await fetch(env.ALERT_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: message, text: message }),
      }).catch(() => {});
    }
    return { healthy: false, message };
  }
  return { healthy: true, message: `Healthy. Last successful run: ${row.started_at}` };
}
