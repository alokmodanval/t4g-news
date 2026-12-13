import type {
  ArticleRecord,
  CategoryRecord,
  CityRecord,
  EbookRecord,
  NewsSourceRecord,
  NovelChapterRecord,
  NovelRecord,
  MacroIndicatorRecord,
  NotificationRecord,
  ParliamentBillRecord,
  StateRecord,
  SupportedLanguage,
} from '@t4g/shared';

export async function getActiveCategories(db: D1Database): Promise<CategoryRecord[]> {
  const { results } = await db
    .prepare('SELECT * FROM categories WHERE is_active = 1 ORDER BY display_order ASC')
    .all<CategoryRecord>();
  return results ?? [];
}

export async function getPublishedArticles(
  db: D1Database,
  options: {
    language?: SupportedLanguage;
    categorySlug?: string;
    categorySlugs?: string[];
    articleType?: string;
    breakingOnly?: boolean;
    featuredOnly?: boolean;
    editorsPickOnly?: boolean;
    hoursAgo?: number;
    orderBy?: 'latest' | 'trending' | 'most_read';
    limit?: number;
    offset?: number;
  } = {}
): Promise<ArticleRecord[]> {
  const where: string[] = ["a.workflow_status IN ('published', 'updated', 'corrected')"];
  const binds: unknown[] = [];

  if (options.language) {
    where.push('a.language = ?');
    binds.push(options.language);
  }
  if (options.categorySlug) {
    where.push('c.slug = ?');
    binds.push(options.categorySlug);
  }
  if (options.categorySlugs && options.categorySlugs.length > 0) {
    const cleanSlugs = options.categorySlugs.slice(0, 12);
    where.push(`c.slug IN (${cleanSlugs.map(() => '?').join(',')})`);
    binds.push(...cleanSlugs);
  }
  if (options.articleType) {
    where.push('a.article_type = ?');
    binds.push(options.articleType);
  }
  if (options.breakingOnly) where.push('a.is_breaking = 1');
  if (options.featuredOnly) where.push('a.is_featured = 1');
  if (options.editorsPickOnly) where.push('a.is_editors_pick = 1');
  if (options.hoursAgo && options.hoursAgo > 0) {
    where.push("COALESCE(a.published_at, a.created_at) >= datetime('now', '-' || ? || ' hours')");
    binds.push(Math.floor(options.hoursAgo));
  }

  const orderSql =
    options.orderBy === 'trending'
      ? 'a.trending_score DESC, a.published_at DESC'
      : options.orderBy === 'most_read'
      ? 'a.view_count DESC, a.published_at DESC'
      : 'a.published_at DESC, a.created_at DESC';

  const limit = Math.min(50, Math.max(1, options.limit ?? 12));
  const offset = Math.max(0, options.offset ?? 0);
  binds.push(limit, offset);

  const sql = `
    SELECT a.*, c.slug AS category_slug, c.name_en AS category_name_en, c.name_hi AS category_name_hi,
           au.name AS author_name, au.slug AS author_slug, au.role_title AS author_role
    FROM articles a
    JOIN categories c ON c.id = a.category_id
    JOIN authors au ON au.id = a.author_id
    WHERE ${where.join(' AND ')}
    ORDER BY ${orderSql}
    LIMIT ? OFFSET ?
  `;

  const { results } = await db.prepare(sql).bind(...binds).all<ArticleRecord>();
  return results ?? [];
}

export async function getArticleBySlug(
  db: D1Database,
  slug: string,
  language: SupportedLanguage = 'en'
): Promise<ArticleRecord | null> {
  const row = await db
    .prepare(
      `SELECT a.*, c.slug AS category_slug, c.name_en AS category_name_en, c.name_hi AS category_name_hi,
              au.name AS author_name, au.slug AS author_slug, au.role_title AS author_role
       FROM articles a
       JOIN categories c ON c.id = a.category_id
       JOIN authors au ON au.id = a.author_id
       WHERE a.slug = ? AND a.language = ? AND a.workflow_status IN ('published', 'updated', 'corrected')
       LIMIT 1`
    )
    .bind(slug, language)
    .first<ArticleRecord>();
  return row ?? null;
}

export async function getArticleSources(db: D1Database, articleId: string) {
  const { results } = await db
    .prepare('SELECT source_name, source_url, source_published_at FROM article_sources WHERE article_id = ?')
    .bind(articleId)
    .all<{ source_name: string; source_url: string; source_published_at: string | null }>();
  return results ?? [];
}

export async function searchArticlesFTS(
  db: D1Database,
  query: string,
  options: { language?: string; categorySlug?: string; limit?: number; offset?: number } = {}
): Promise<ArticleRecord[]> {
  const sanitized = query.replace(/["'*()]/g, ' ').trim();
  if (!sanitized) return [];
  const ftsQuery = sanitized
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => `"${w}"*`)
    .join(' AND ');

  const where: string[] = ["a.workflow_status IN ('published', 'updated', 'corrected')"];
  const binds: unknown[] = [ftsQuery];
  if (options.language) {
    where.push('a.language = ?');
    binds.push(options.language);
  }
  if (options.categorySlug) {
    where.push('c.slug = ?');
    binds.push(options.categorySlug);
  }
  binds.push(Math.min(30, options.limit ?? 15), Math.max(0, options.offset ?? 0));

  const sql = `
    SELECT a.*, c.slug AS category_slug, c.name_en AS category_name_en, c.name_hi AS category_name_hi,
           au.name AS author_name, au.slug AS author_slug
    FROM articles_fts f
    JOIN articles a ON a.id = f.article_id
    JOIN categories c ON c.id = a.category_id
    JOIN authors au ON au.id = a.author_id
    WHERE articles_fts MATCH ? AND ${where.join(' AND ')}
    ORDER BY bm25(articles_fts), a.published_at DESC
    LIMIT ? OFFSET ?
  `;
  const { results } = await db.prepare(sql).bind(...binds).all<ArticleRecord>();
  return results ?? [];
}

export async function getEbooks(db: D1Database, limit = 20): Promise<EbookRecord[]> {
  const { results } = await db
    .prepare("SELECT * FROM ebooks WHERE status = 'published' ORDER BY published_at DESC LIMIT ?")
    .bind(limit)
    .all<EbookRecord>();
  return results ?? [];
}

export async function getNovels(db: D1Database, limit = 20): Promise<NovelRecord[]> {
  const { results } = await db
    .prepare("SELECT * FROM novels WHERE status IN ('published', 'completed') ORDER BY published_at DESC LIMIT ?")
    .bind(limit)
    .all<NovelRecord>();
  return results ?? [];
}

export async function getNovelChapters(db: D1Database, novelId: string): Promise<NovelChapterRecord[]> {
  const { results } = await db
    .prepare("SELECT * FROM novel_chapters WHERE novel_id = ? AND status = 'published' ORDER BY chapter_number ASC")
    .bind(novelId)
    .all<NovelChapterRecord>();
  return results ?? [];
}

export async function getActiveNewsSources(db: D1Database): Promise<NewsSourceRecord[]> {
  const { results } = await db
    .prepare('SELECT * FROM news_sources WHERE is_active = 1 ORDER BY reliability_tier ASC')
    .all<NewsSourceRecord>();
  return results ?? [];
}

export async function acquireJobLock(db: D1Database, lockName: string, ownerId: string, ttlSeconds = 300): Promise<boolean> {
  // Clean up expired stale locks first
  await db
    .prepare("DELETE FROM job_locks WHERE lock_name = ? AND expires_at <= datetime('now')")
    .bind(lockName)
    .run();

  const res = await db
    .prepare(
      `INSERT OR IGNORE INTO job_locks (lock_name, owner_id, acquired_at, expires_at)
       VALUES (?, ?, datetime('now'), datetime('now', '+' || ? || ' seconds'))`
    )
    .bind(lockName, ownerId, ttlSeconds)
    .run();
  return (res.meta?.changes ?? 0) > 0;
}

export async function releaseJobLock(db: D1Database, lockName: string, ownerId: string): Promise<void> {
  await db
    .prepare('DELETE FROM job_locks WHERE lock_name = ? AND owner_id = ?')
    .bind(lockName, ownerId)
    .run();
}

export async function getDailyAiTokensUsed(db: D1Database): Promise<number> {
  const row = await db
    .prepare("SELECT COALESCE(SUM(total_tokens), 0) AS total FROM ai_usage WHERE date(created_at) = date('now')")
    .first<{ total: number }>();
  return row?.total ?? 0;
}

export async function getSystemSetting(db: D1Database, key: string, fallback: string): Promise<string> {
  const row = await db
    .prepare('SELECT value FROM system_settings WHERE key = ?')
    .bind(key)
    .first<{ value: string }>();
  return row?.value ?? fallback;
}

export async function logAuditAction(
  db: D1Database,
  params: {
    actorUserId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    details?: Record<string, unknown>;
    ipHash?: string | null;
  }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, details_json, ip_hash)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(
      params.actorUserId ?? null,
      params.action,
      params.entityType,
      params.entityId ?? null,
      JSON.stringify(params.details ?? {}),
      params.ipHash ?? null
    )
    .run();
}

export async function getMacroIndicators(db: D1Database): Promise<MacroIndicatorRecord[]> {
  try {
    const { results } = await db
      .prepare('SELECT * FROM macro_indicators ORDER BY indicator_key ASC')
      .all<MacroIndicatorRecord>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function getArticlesByTagSlug(
  db: D1Database,
  tagSlug: string,
  limit = 24,
  language?: SupportedLanguage
): Promise<ArticleRecord[]> {
  const where = ["t.slug = ?", "a.workflow_status IN ('published', 'updated', 'corrected')"];
  const binds: unknown[] = [tagSlug];
  if (language) {
    where.push('a.language = ?');
    binds.push(language);
  }
  binds.push(limit);

  const { results } = await db
    .prepare(
      `SELECT a.*, c.slug AS category_slug, c.name_en AS category_name_en, c.name_hi AS category_name_hi,
              au.name AS author_name, au.slug AS author_slug
       FROM articles a
       JOIN article_tags atg ON atg.article_id = a.id
       JOIN tags t ON t.id = atg.tag_id
       JOIN categories c ON c.id = a.category_id
       JOIN authors au ON au.id = a.author_id
       WHERE ${where.join(' AND ')}
       ORDER BY a.published_at DESC
       LIMIT ?`
    )
    .bind(...binds)
    .all<ArticleRecord>();
  return results ?? [];
}

export async function getArticleTranslationSlug(
  db: D1Database,
  articleId: string,
  targetLang: SupportedLanguage
): Promise<string | null> {
  if (targetLang === 'hi') {
    const row = await db
      .prepare(
        `SELECT a.slug
         FROM article_translations t
         JOIN articles a ON a.id = t.translated_article_id
         WHERE t.source_article_id = ? AND t.language = 'hi'
           AND a.workflow_status IN ('published', 'updated', 'corrected')
         LIMIT 1`
      )
      .bind(articleId)
      .first<{ slug: string }>();
    return row?.slug ?? null;
  }

  const row = await db
    .prepare(
      `SELECT a.slug
       FROM article_translations t
       JOIN articles a ON a.id = t.source_article_id
       WHERE t.translated_article_id = ? AND a.language = 'en'
         AND a.workflow_status IN ('published', 'updated', 'corrected')
       LIMIT 1`
    )
    .bind(articleId)
    .first<{ slug: string }>();
  return row?.slug ?? null;
}

export async function getArticlesBySlugs(db: D1Database, slugs: string[]): Promise<ArticleRecord[]> {
  const clean = slugs.map((s) => s.trim()).filter(Boolean).slice(0, 30);
  if (clean.length === 0) return [];
  const { results } = await db
    .prepare(
      `SELECT a.*, c.slug AS category_slug, c.name_en AS category_name_en, c.name_hi AS category_name_hi,
              au.name AS author_name, au.slug AS author_slug
       FROM articles a
       JOIN categories c ON c.id = a.category_id
       JOIN authors au ON au.id = a.author_id
       WHERE a.slug IN (${clean.map(() => '?').join(',')})
         AND a.workflow_status IN ('published', 'updated', 'corrected')
       ORDER BY a.published_at DESC`
    )
    .bind(...clean)
    .all<ArticleRecord>();
  return results ?? [];
}

export interface RetentionCleanupResult {
  retentionDays: number;
  articlesDeleted: number;
  rawItemsDeleted: number;
  jobsDeleted: number;
  sessionsDeleted: number;
  tagsDeleted: number;
}

export async function getRetentionStats(db: D1Database, retentionDays = 7) {
  const days = Math.max(1, Math.floor(retentionDays));
  const [totalArticles, expiredArticles, totalRawItems, expiredRawItems, totalJobs] = await Promise.all([
    db.prepare('SELECT COUNT(*) AS n FROM articles').first<{ n: number }>(),
    db
      .prepare(
        "SELECT COUNT(*) AS n FROM articles WHERE COALESCE(published_at, created_at) < datetime('now', '-' || ? || ' days')"
      )
      .bind(days)
      .first<{ n: number }>(),
    db.prepare('SELECT COUNT(*) AS n FROM raw_news_items').first<{ n: number }>(),
    db
      .prepare("SELECT COUNT(*) AS n FROM raw_news_items WHERE fetched_at < datetime('now', '-' || ? || ' days')")
      .bind(days)
      .first<{ n: number }>(),
    db.prepare('SELECT COUNT(*) AS n FROM automation_jobs').first<{ n: number }>(),
  ]);
  return {
    retentionDays: days,
    totalArticles: totalArticles?.n ?? 0,
    expiredArticles: expiredArticles?.n ?? 0,
    totalRawItems: totalRawItems?.n ?? 0,
    expiredRawItems: expiredRawItems?.n ?? 0,
    totalJobs: totalJobs?.n ?? 0,
  };
}

/**
 * Automatically prunes news articles, raw feed items, and stale operational telemetry
 * older than `retentionDays` (default 7 days) to keep D1 storage lean and fast.
 */
export async function pruneOldNewsData(db: D1Database, retentionDays = 7): Promise<RetentionCleanupResult> {
  const days = Math.max(1, Math.floor(retentionDays));
  const telemetryDays = Math.max(days, 14);

  // 1. Delete news articles older than retention window (FK cascades clean sources, tags, translations, revisions, corrections, reviews; FTS5 trigger cleans articles_fts)
  const artDel = await db
    .prepare(
      `DELETE FROM articles
       WHERE COALESCE(published_at, created_at) < datetime('now', '-' || ? || ' days')`
    )
    .bind(days)
    .run();

  // 2. Clean orphaned article bookmarks & orphaned tags
  await db.prepare("DELETE FROM bookmarks WHERE item_type = 'article' AND item_id NOT IN (SELECT id FROM articles)").run();
  const tagDel = await db.prepare('DELETE FROM tags WHERE id NOT IN (SELECT DISTINCT tag_id FROM article_tags)').run();

  // 3. Delete old raw_news_items and stale news_clusters
  const rawDel = await db
    .prepare("DELETE FROM raw_news_items WHERE fetched_at < datetime('now', '-' || ? || ' days')")
    .bind(days)
    .run();
  await db
    .prepare("DELETE FROM news_clusters WHERE last_seen_at < datetime('now', '-' || ? || ' days')")
    .bind(days)
    .run();

  // 4. Trim operational logs, analytics, resolved failed jobs, and expired sessions
  const jobDel = await db
    .prepare("DELETE FROM automation_jobs WHERE started_at < datetime('now', '-' || ? || ' days')")
    .bind(telemetryDays)
    .run();
  await db
    .prepare("DELETE FROM ai_usage WHERE created_at < datetime('now', '-' || ? || ' days')")
    .bind(telemetryDays)
    .run();
  await db
    .prepare("DELETE FROM analytics_events WHERE created_at < datetime('now', '-' || ? || ' days')")
    .bind(telemetryDays)
    .run();
  await db
    .prepare(
      "DELETE FROM failed_jobs WHERE status IN ('resolved', 'dead_letter') AND updated_at < datetime('now', '-' || ? || ' days')"
    )
    .bind(days)
    .run();
  const sesDel = await db.prepare("DELETE FROM user_sessions WHERE expires_at <= datetime('now')").run();
  await db
    .prepare("DELETE FROM notifications WHERE user_id IS NULL AND created_at < datetime('now', '-' || ? || ' days')")
    .bind(days)
    .run()
    .catch(() => {});

  return {
    retentionDays: days,
    articlesDeleted: artDel.meta?.changes ?? 0,
    rawItemsDeleted: rawDel.meta?.changes ?? 0,
    jobsDeleted: jobDel.meta?.changes ?? 0,
    sessionsDeleted: sesDel.meta?.changes ?? 0,
    tagsDeleted: tagDel.meta?.changes ?? 0,
  };
}

export async function getAllStates(db: D1Database, lang: SupportedLanguage = 'en'): Promise<StateRecord[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT s.*,
                (SELECT COUNT(*) FROM articles a
                 WHERE a.state_slug = s.slug AND a.language = ?
                   AND a.workflow_status IN ('published', 'updated', 'corrected')) AS article_count
         FROM states s
         WHERE s.is_active = 1
         ORDER BY s.display_order ASC, s.name_en ASC`
      )
      .bind(lang)
      .all<StateRecord>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function getStateBySlug(db: D1Database, slug: string): Promise<StateRecord | null> {
  try {
    const row = await db
      .prepare('SELECT * FROM states WHERE slug = ? AND is_active = 1 LIMIT 1')
      .bind(slug)
      .first<StateRecord>();
    return row ?? null;
  } catch {
    return null;
  }
}

export async function getCitiesByStateId(db: D1Database, stateId: number): Promise<CityRecord[]> {
  try {
    const { results } = await db
      .prepare('SELECT * FROM cities WHERE state_id = ? AND is_active = 1 ORDER BY is_capital DESC, name_en ASC')
      .bind(stateId)
      .all<CityRecord>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function getAllStatesWithCities(
  db: D1Database,
  lang: SupportedLanguage = 'en'
): Promise<Array<StateRecord & { cities: CityRecord[] }>> {
  const states = await getAllStates(db, lang);
  if (states.length === 0) return [];
  try {
    const { results: allCities } = await db
      .prepare('SELECT * FROM cities WHERE is_active = 1 ORDER BY is_capital DESC, name_en ASC')
      .all<CityRecord>();
    const map = new Map<number, CityRecord[]>();
    for (const c of allCities ?? []) {
      const list = map.get(c.state_id);
      if (list) list.push(c);
      else map.set(c.state_id, [c]);
    }
    return states.map((s) => ({ ...s, cities: map.get(s.id) ?? [] }));
  } catch {
    return states.map((s) => ({ ...s, cities: [] }));
  }
}

export async function getGeoArticles(
  db: D1Database,
  options: {
    stateSlug?: string;
    citySlug?: string;
    language?: SupportedLanguage;
    limit?: number;
    offset?: number;
  }
): Promise<ArticleRecord[]> {
  const where: string[] = ["a.workflow_status IN ('published', 'updated', 'corrected')"];
  const binds: unknown[] = [];
  if (options.language) {
    where.push('a.language = ?');
    binds.push(options.language);
  }
  if (options.stateSlug) {
    where.push('a.state_slug = ?');
    binds.push(options.stateSlug);
  }
  if (options.citySlug) {
    where.push('a.city_slug = ?');
    binds.push(options.citySlug);
  }
  const limit = Math.min(50, Math.max(1, options.limit ?? 18));
  const offset = Math.max(0, options.offset ?? 0);
  binds.push(limit, offset);

  const { results } = await db
    .prepare(
      `SELECT a.*, c.slug AS category_slug, c.name_en AS category_name_en, c.name_hi AS category_name_hi,
              au.name AS author_name, au.slug AS author_slug, au.role_title AS author_role
       FROM articles a
       JOIN categories c ON c.id = a.category_id
       JOIN authors au ON au.id = a.author_id
       WHERE ${where.join(' AND ')}
       ORDER BY a.published_at DESC, a.created_at DESC
       LIMIT ? OFFSET ?`
    )
    .bind(...binds)
    .all<ArticleRecord>();
  return results ?? [];
}

export async function getParliamentArticles(
  db: D1Database,
  options: { language?: SupportedLanguage; house?: string; limit?: number; offset?: number } = {}
): Promise<ArticleRecord[]> {
  const where: string[] = [
    "a.workflow_status IN ('published', 'updated', 'corrected')",
    "(a.parliament_house IS NOT NULL AND a.parliament_house != '')",
  ];
  const binds: unknown[] = [];
  if (options.language) {
    where.push('a.language = ?');
    binds.push(options.language);
  }
  if (options.house) {
    if (options.house === 'lok_sabha' || options.house === 'rajya_sabha') {
      where.push("(a.parliament_house = ? OR a.parliament_house = 'both')");
      binds.push(options.house);
    } else {
      where.push('a.parliament_house = ?');
      binds.push(options.house);
    }
  }
  const limit = Math.min(50, Math.max(1, options.limit ?? 20));
  const offset = Math.max(0, options.offset ?? 0);
  binds.push(limit, offset);

  try {
    const { results } = await db
      .prepare(
        `SELECT a.*, c.slug AS category_slug, c.name_en AS category_name_en, c.name_hi AS category_name_hi,
                au.name AS author_name, au.slug AS author_slug
         FROM articles a
         JOIN categories c ON c.id = a.category_id
         JOIN authors au ON au.id = a.author_id
         WHERE ${where.join(' AND ')}
         ORDER BY a.published_at DESC, a.created_at DESC
         LIMIT ? OFFSET ?`
      )
      .bind(...binds)
      .all<ArticleRecord>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function getParliamentBills(db: D1Database, limit = 25): Promise<ParliamentBillRecord[]> {
  try {
    const { results } = await db
      .prepare('SELECT * FROM parliament_bills ORDER BY updated_at DESC, created_at DESC LIMIT ?')
      .bind(limit)
      .all<ParliamentBillRecord>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function upsertParliamentBill(
  db: D1Database,
  bill: {
    id: string;
    slug: string;
    titleEn: string;
    titleHi?: string;
    house: string;
    billStage: string;
    ministry?: string;
    summaryEn: string;
    summaryHi?: string;
    sourceName: string;
    sourceUrl: string;
  }
): Promise<void> {
  try {
    await db
      .prepare(
        `INSERT INTO parliament_bills (
           id, slug, title_en, title_hi, house, bill_stage, ministry, summary_en, summary_hi, source_name, source_url, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(slug) DO UPDATE SET
           bill_stage = excluded.bill_stage,
           house = excluded.house,
           summary_en = excluded.summary_en,
           summary_hi = CASE WHEN excluded.summary_hi != '' THEN excluded.summary_hi ELSE parliament_bills.summary_hi END,
           source_url = excluded.source_url,
           updated_at = datetime('now')`
      )
      .bind(
        bill.id,
        bill.slug,
        bill.titleEn.slice(0, 220),
        (bill.titleHi || '').slice(0, 240),
        bill.house.slice(0, 40),
        bill.billStage.slice(0, 60),
        (bill.ministry || '').slice(0, 120),
        bill.summaryEn.slice(0, 600),
        (bill.summaryHi || '').slice(0, 600),
        bill.sourceName.slice(0, 120),
        bill.sourceUrl
      )
      .run();
  } catch {
    // Non-fatal if migration hasn't run yet in unit tests
  }
}

export async function insertBroadcastNotification(
  db: D1Database,
  params: {
    id: string;
    title: string;
    body: string;
    targetUrl: string;
    language: SupportedLanguage;
    categorySlug: string;
    isBreaking: number;
  }
): Promise<void> {
  try {
    const existing = await db
      .prepare('SELECT id FROM notifications WHERE user_id IS NULL AND target_url = ? LIMIT 1')
      .bind(params.targetUrl)
      .first<{ id: string }>();
    if (existing) return;

    await db
      .prepare(
        `INSERT INTO notifications (id, user_id, title, body, target_url, language, category_slug, is_breaking)
         VALUES (?, NULL, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        params.id,
        params.title.slice(0, 180),
        params.body.slice(0, 260),
        params.targetUrl,
        params.language,
        params.categorySlug,
        params.isBreaking ? 1 : 0
      )
      .run();
  } catch {
    // Non-fatal if migration 0009 not yet applied
  }
}

export async function getRecentNotifications(
  db: D1Database,
  options: { language?: SupportedLanguage; limit?: number } = {}
): Promise<NotificationRecord[]> {
  try {
    const lang = options.language === 'hi' ? 'hi' : 'en';
    const limit = Math.min(40, Math.max(1, options.limit ?? 15));
    const { results } = await db
      .prepare(
        `SELECT * FROM notifications
         WHERE user_id IS NULL AND language = ?
         ORDER BY created_at DESC
         LIMIT ?`
      )
      .bind(lang, limit)
      .all<NotificationRecord>();
    return results ?? [];
  } catch {
    return [];
  }
}

export async function savePushSubscription(
  db: D1Database,
  sub: {
    id: string;
    endpoint: string;
    p256dh?: string;
    auth?: string;
    language?: SupportedLanguage;
    topics?: string[];
    userAgent?: string;
  }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO push_subscriptions (id, endpoint, p256dh, auth, language, topics_json, user_agent, is_active, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, datetime('now'))
       ON CONFLICT(endpoint) DO UPDATE SET
         p256dh = excluded.p256dh,
         auth = excluded.auth,
         language = excluded.language,
         topics_json = excluded.topics_json,
         is_active = 1,
         updated_at = datetime('now')`
    )
    .bind(
      sub.id,
      sub.endpoint.slice(0, 500),
      (sub.p256dh || '').slice(0, 300),
      (sub.auth || '').slice(0, 120),
      sub.language === 'hi' ? 'hi' : 'en',
      JSON.stringify((sub.topics ?? ['breaking', 'india', 'sports', 'parliament', 'artificial-intelligence']).slice(0, 15)),
      (sub.userAgent || '').slice(0, 240)
    )
    .run();
}

export async function disablePushSubscription(db: D1Database, endpoint: string): Promise<void> {
  await db
    .prepare("UPDATE push_subscriptions SET is_active = 0, updated_at = datetime('now') WHERE endpoint = ?")
    .bind(endpoint.slice(0, 500))
    .run();
}

export async function getAuthorBySlug(db: D1Database, slug: string) {
  return db
    .prepare('SELECT * FROM authors WHERE slug = ? AND is_active = 1 LIMIT 1')
    .bind(slug)
    .first<{ id: string; slug: string; name: string; role_title: string; bio: string; is_ai_assisted_desk: number }>();
}

export async function getArticlesByAuthorId(db: D1Database, authorId: string, limit = 24): Promise<ArticleRecord[]> {
  const { results } = await db
    .prepare(
      `SELECT a.*, c.slug AS category_slug, c.name_en AS category_name_en, c.name_hi AS category_name_hi,
              au.name AS author_name, au.slug AS author_slug
       FROM articles a
       JOIN categories c ON c.id = a.category_id
       JOIN authors au ON au.id = a.author_id
       WHERE a.author_id = ? AND a.workflow_status IN ('published', 'updated', 'corrected')
       ORDER BY a.published_at DESC
       LIMIT ?`
    )
    .bind(authorId, limit)
    .all<ArticleRecord>();
  return results ?? [];
}
