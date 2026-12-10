import type {
  ArticleRecord,
  CategoryRecord,
  EbookRecord,
  NewsSourceRecord,
  NovelChapterRecord,
  NovelRecord,
  MacroIndicatorRecord,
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
    articleType?: string;
    breakingOnly?: boolean;
    featuredOnly?: boolean;
    editorsPickOnly?: boolean;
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
  if (options.articleType) {
    where.push('a.article_type = ?');
    binds.push(options.articleType);
  }
  if (options.breakingOnly) where.push('a.is_breaking = 1');
  if (options.featuredOnly) where.push('a.is_featured = 1');
  if (options.editorsPickOnly) where.push('a.is_editors_pick = 1');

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

export async function getArticlesByTagSlug(db: D1Database, tagSlug: string, limit = 24): Promise<ArticleRecord[]> {
  const { results } = await db
    .prepare(
      `SELECT a.*, c.slug AS category_slug, c.name_en AS category_name_en, c.name_hi AS category_name_hi,
              au.name AS author_name, au.slug AS author_slug
       FROM articles a
       JOIN article_tags atg ON atg.article_id = a.id
       JOIN tags t ON t.id = atg.tag_id
       JOIN categories c ON c.id = a.category_id
       JOIN authors au ON au.id = a.author_id
       WHERE t.slug = ? AND a.workflow_status IN ('published', 'updated', 'corrected')
       ORDER BY a.published_at DESC
       LIMIT ?`
    )
    .bind(tagSlug, limit)
    .all<ArticleRecord>();
  return results ?? [];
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
