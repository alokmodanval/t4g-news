export const BRAND = {
  name: 'T4G News',
  fullName: 'Tools4GenZ News',
  publisher: 'T4G News — A Tools4GenZ Initiative',
  tagline: 'Stay Informed. Stay Ahead.',
  siteUrl: 'https://t4gnews.tools4genz.com',
  parentUrl: 'https://tools4genz.com',
  defaultLanguage: 'en' as const,
  supportedLanguages: ['en', 'hi'] as const,
  contactEmail: 'editorial@tools4genz.com',
  grievanceEmail: 'grievance@tools4genz.com',
} as const;

export type SupportedLanguage = (typeof BRAND.supportedLanguages)[number];

export type WorkflowStatus =
  | 'discovered'
  | 'validated'
  | 'processing'
  | 'verification'
  | 'pending_review'
  | 'approved'
  | 'published'
  | 'updated'
  | 'corrected'
  | 'archived'
  | 'rejected'
  | 'draft';

export type ArticleType =
  | 'news'
  | 'explainer'
  | 'briefing'
  | 'fact_check'
  | 'opinion'
  | 'analysis';

export interface Env {
  DB: D1Database;
  CACHE: KVNamespace;
  MEDIA?: R2Bucket;
  SITE_URL?: string;
  PARENT_SITE_URL?: string;
  ENVIRONMENT?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  GEMINI_FALLBACK_MODEL?: string;
  GROQ_API_KEY?: string;
  GROQ_MODEL?: string;
  AI_DAILY_TOKEN_BUDGET?: string;
  AI_MAX_ARTICLES_PER_HOUR?: string;
  AI_MAX_ARTICLES_PER_DAY?: string;
  SESSION_SECRET?: string;
  ADMIN_BOOTSTRAP_EMAIL?: string;
  ADMIN_BOOTSTRAP_PASSWORD_HASH?: string;
  GOOGLE_OAUTH_CLIENT_ID?: string;
  GOOGLE_OAUTH_CLIENT_SECRET?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  INDEXNOW_KEY?: string;
  ALERT_WEBHOOK_URL?: string;
  CF_WEB_ANALYTICS_TOKEN?: string;
  GSC_SITE_VERIFICATION?: string;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
}

export interface CategoryRecord {
  id: number;
  slug: string;
  name_en: string;
  name_hi: string;
  description_en: string;
  description_hi: string;
  display_order: number;
  is_featured: number;
  is_active: number;
}

export interface ArticleRecord {
  id: string;
  slug: string;
  language: SupportedLanguage;
  headline: string;
  subheading: string;
  summary: string;
  key_takeaways: string;
  body_html: string;
  background_context: string;
  why_it_matters: string;
  timeline_json: string;
  entities_json: string;
  faq_json: string;
  article_type: ArticleType;
  category_id: number;
  category_slug?: string;
  category_name_en?: string;
  category_name_hi?: string;
  author_id: string;
  author_name?: string;
  author_slug?: string;
  author_role?: string;
  featured_image_url: string | null;
  featured_image_alt: string;
  featured_image_credit: string;
  reading_time_minutes: number;
  seo_title: string;
  meta_description: string;
  canonical_url: string | null;
  workflow_status: WorkflowStatus;
  verification_status: string;
  review_reasons: string;
  is_ai_assisted: number;
  ai_disclosure_text: string;
  is_breaking: number;
  is_featured: number;
  is_editors_pick: number;
  is_sponsored: number;
  source_published_at: string | null;
  published_at: string | null;
  scheduled_at: string | null;
  updated_at: string;
  created_at: string;
  view_count: number;
  trending_score: number;
  state_slug?: string | null;
  city_slug?: string | null;
  parliament_house?: string | null;
}

export interface StateRecord {
  id: number;
  slug: string;
  name_en: string;
  name_hi: string;
  state_type: 'state' | 'ut';
  region: string;
  capital_en: string;
  capital_hi: string;
  display_order: number;
  last_fetched_at?: string | null;
  is_active: number;
  article_count?: number;
}

export interface CityRecord {
  id: number;
  state_id: number;
  slug: string;
  name_en: string;
  name_hi: string;
  is_capital: number;
  is_active: number;
}

export interface NotificationRecord {
  id: string;
  user_id?: string | null;
  title: string;
  body: string;
  target_url: string | null;
  language: SupportedLanguage;
  category_slug: string;
  is_breaking: number;
  is_read: number;
  created_at: string;
}

export interface ParliamentBillRecord {
  id: string;
  slug: string;
  title_en: string;
  title_hi: string;
  house: string;
  bill_stage: string;
  ministry: string;
  summary_en: string;
  summary_hi: string;
  source_name: string;
  source_url: string;
  updated_at: string;
  created_at: string;
}

export interface NewsSourceRecord {
  id: string;
  name: string;
  source_url: string;
  feed_url: string;
  source_type: 'rss' | 'atom' | 'json_feed' | 'api';
  language: string;
  region: string;
  default_category_slug: string | null;
  reliability_tier: 'official' | 'high' | 'standard';
  license_notes: string;
  attribution_required: number;
  rate_limit_minutes: number;
  requires_manual_review: number;
  etag: string | null;
  last_modified: string | null;
  last_fetched_at: string | null;
  last_success_at: string | null;
  failure_count: number;
  is_active: number;
}

export interface EbookRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  author_name: string;
  category: string;
  language: string;
  description: string;
  cover_image_url: string | null;
  r2_file_key: string | null;
  file_format: 'html' | 'pdf' | 'epub';
  content_html: string;
  reading_time_minutes: number;
  license_type: string;
  license_notes: string;
  allow_download: number;
  is_premium: number;
  status: string;
  published_at: string;
}

export interface NovelRecord {
  id: string;
  slug: string;
  title: string;
  author_name: string;
  genre: string;
  series_name: string | null;
  language: string;
  synopsis: string;
  cover_image_url: string | null;
  license_type: string;
  license_notes: string;
  status: string;
  published_at: string;
}

export interface NovelChapterRecord {
  id: string;
  novel_id: string;
  chapter_number: number;
  title: string;
  content_html: string;
  word_count: number;
  status: string;
  published_at: string;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90) || 'article';
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function estimateReadingTime(htmlOrText: string): number {
  const text = htmlOrText.replace(/<[^>]*>/g, ' ').trim();
  const words = text ? text.split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(words / 220));
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function formatIsoDate(dateStr: string | null | undefined): string {
  if (!dateStr) return new Date().toISOString();
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function formatDisplayDate(dateStr: string | null | undefined, lang: SupportedLanguage = 'en'): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(d) + ' IST';
}

export function formatArticleTypeLabel(articleType: string, lang: SupportedLanguage = 'en'): string {
  const labelsEn: Record<string, string> = {
    news: 'Report',
    explainer: 'Explainer',
    briefing: 'Daily Briefing',
    fact_check: 'Fact Check',
    opinion: 'Opinion',
    analysis: 'Analysis',
  };
  const labelsHi: Record<string, string> = {
    news: 'रिपोर्ट',
    explainer: 'एक्सप्लेनर',
    briefing: 'दैनिक ब्रीफिंग',
    fact_check: 'फैक्ट चेक',
    opinion: 'विचार',
    analysis: 'विश्लेषण',
  };
  return (lang === 'hi' ? labelsHi[articleType] : labelsEn[articleType]) || articleType.replace(/_/g, ' ');
}

export interface MacroIndicatorRecord {
  indicator_key: string;
  country_code: string;
  label_en: string;
  label_hi: string;
  value_text: string;
  data_year: string;
  source_name: string;
  source_url: string;
  updated_at: string;
}
