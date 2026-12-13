import { validateOutboundUrl, sha256Hex } from '@t4g/security';
import type { NewsSourceRecord } from '@t4g/shared';

export interface NormalizedFeedItem {
  externalGuid: string;
  canonicalUrl: string;
  title: string;
  summary: string;
  contentSnippet: string;
  imageUrl: string | null;
  publishedAt: string;
  contentHash: string;
  publisherName?: string | null;
}

export interface FetchFeedResult {
  notModified: boolean;
  etag: string | null;
  lastModified: string | null;
  items: NormalizedFeedItem[];
}

export function normalizeCanonicalUrl(raw: string): string {
  try {
    let u = new URL(raw.trim());
    // Unwrap Bing News apiclick redirect to real publisher canonical URL
    if (u.hostname.endsWith('bing.com') && u.pathname.includes('/news/apiclick')) {
      const inner = u.searchParams.get('url');
      if (inner) {
        u = new URL(inner);
      }
    }
    const stripParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid', 'ref'];
    for (const p of stripParams) u.searchParams.delete(p);
    u.hash = '';
    return u.toString();
  } catch {
    return raw.trim();
  }
}

function decodeEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractRawTag(xml: string, tag: string): string {
  const rx = new RegExp(String.raw`<${tag}(?:\s[^>]*)?>([\s\S]*?)<\/${tag}>`, 'i');
  const m = xml.match(rx);
  return m?.[1] ? m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1') : '';
}

function extractTag(xml: string, tag: string): string {
  const raw = extractRawTag(xml, tag);
  return raw ? decodeEntities(raw) : '';
}

function extractLink(xml: string): string {
  const atomHref = xml.match(/<link[^>]+href=["']([^"']+)["'][^>]*>/i);
  if (atomHref?.[1]) return atomHref[1].trim();
  return extractTag(xml, 'link');
}

function extractImage(xml: string): string | null {
  const candidates: string[] = [];

  const mediaMatch = xml.match(/<media:(?:content|thumbnail)\b[^>]*\burl=["']([^"']+)["'][^>]*>/i);
  if (mediaMatch?.[1]) candidates.push(mediaMatch[1]);

  const enclosureTags = xml.match(/<enclosure\b[^>]*>/gi) ?? [];
  for (const tag of enclosureTags) {
    if (/type=["']image\//i.test(tag)) {
      const urlMatch = tag.match(/\burl=["']([^"']+)["']/i);
      if (urlMatch?.[1]) candidates.push(urlMatch[1]);
    }
  }

  const itunesMatch = xml.match(/<itunes:image\b[^>]*\bhref=["']([^"']+)["'][^>]*>/i);
  if (itunesMatch?.[1]) candidates.push(itunesMatch[1]);

  const bingImg = extractRawTag(xml, 'News:Image');
  if (bingImg) {
    candidates.push(bingImg.trim().replace(/^http:\/\//i, 'https://'));
  }

  const rawBody =
    extractRawTag(xml, 'content:encoded') ||
    extractRawTag(xml, 'description') ||
    extractRawTag(xml, 'summary') ||
    extractRawTag(xml, 'content');
  if (rawBody) {
    const imgMatch = rawBody.match(/<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/i);
    if (imgMatch?.[1]) candidates.push(imgMatch[1]);
  }

  for (const raw of candidates) {
    const decoded = raw.replace(/&amp;/g, '&').trim();
    const check = validateOutboundUrl(decoded);
    if (check.valid && check.normalized) {
      return check.normalized;
    }
  }
  return null;
}

export async function parseFeedPayload(
  payload: string,
  sourceType: NewsSourceRecord['source_type']
): Promise<NormalizedFeedItem[]> {
  const results: NormalizedFeedItem[] = [];

  if (sourceType === 'json_feed' || sourceType === 'api') {
    const parsed = JSON.parse(payload) as { items?: Array<Record<string, unknown>> };
    for (const item of parsed.items ?? []) {
      const title = String(item.title ?? '').trim();
      const url = normalizeCanonicalUrl(String(item.url ?? item.link ?? ''));
      if (!title || !validateOutboundUrl(url).valid) continue;
      const summary = decodeEntities(String(item.summary ?? item.content_text ?? ''));
      const date = item.date_published ? new Date(String(item.date_published)) : new Date();
      if (!Number.isFinite(date.getTime())) continue;
      const publishedAt = date.toISOString();
      const contentHash = await sha256Hex(`${url}|${title.toLowerCase()}`);
      results.push({
        externalGuid: String(item.id ?? url),
        canonicalUrl: url,
        title,
        summary: summary.slice(0, 600),
        contentSnippet: summary.slice(0, 1500),
        imageUrl: typeof item.image === 'string' ? item.image : null,
        publishedAt,
        contentHash,
      });
    }
    return results;
  }

  // RSS 2.0 <item> or Atom <entry>
  const blocks = payload.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) ?? [];
  for (const block of blocks.slice(0, 25)) {
    const title = extractTag(block, 'title');
    const rawLink = extractLink(block);
    if (!title || !rawLink) continue;

    const urlCheck = validateOutboundUrl(rawLink);
    if (!urlCheck.valid || !urlCheck.normalized) continue;

    const canonicalUrl = normalizeCanonicalUrl(urlCheck.normalized);
    const summary = extractTag(block, 'description') || extractTag(block, 'summary');
    const content = extractTag(block, 'content:encoded') || extractTag(block, 'content') || summary;
    const rawDate =
      extractTag(block, 'pubDate') ||
      extractTag(block, 'published') ||
      extractTag(block, 'updated');
    const parsedDate = rawDate ? new Date(rawDate) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const guid = extractTag(block, 'guid') || extractTag(block, 'id') || canonicalUrl;
    const publisherName = extractTag(block, 'source') || extractTag(block, 'News:Source') || null;
    const contentHash = await sha256Hex(`${canonicalUrl}|${title.toLowerCase()}`);

    results.push({
      externalGuid: guid,
      canonicalUrl,
      title,
      summary: summary.slice(0, 600),
      contentSnippet: content.slice(0, 1800),
      imageUrl: extractImage(block),
      publishedAt,
      contentHash,
      publisherName,
    });
  }
  return results;
}

export interface LiveWireFeedItem {
  title: string;
  summary: string;
  url: string;
  publishedAt: string;
  sourceName: string;
  imageUrl: string | null;
}

async function fetchRssUrlAsWire(rssUrl: string, limit: number): Promise<LiveWireFeedItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(rssUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; T4GNewsBot/1.0; +https://t4gnews.tools4genz.com)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9',
      },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = await parseFeedPayload(xml, 'rss');
    return items.slice(0, Math.max(limit, 10)).map((it) => {
      let cleanTitle = it.title;
      let pub = it.publisherName || 'Verified News Wire';
      const dashIdx = it.title.lastIndexOf(' - ');
      if (dashIdx > 15 && !it.publisherName) {
        cleanTitle = it.title.slice(0, dashIdx).trim();
        pub = it.title.slice(dashIdx + 3).trim();
      }
      return {
        title: cleanTitle,
        summary: it.summary && it.summary !== it.title ? it.summary : `${pub} update on ${cleanTitle}`,
        url: it.canonicalUrl,
        publishedAt: it.publishedAt,
        sourceName: pub,
        imageUrl: it.imageUrl,
      };
    });
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetches and KV-caches (20 min) a live news wire using Bing News RSS first
 * (reliable on Cloudflare Edge with thumbnails), falling back to Google News RSS
 * and an optional direct RSS feed URL so no category, state, city, or Parliament page is empty.
 */
export async function fetchLiveGoogleNewsWire(
  query: string,
  lang: 'en' | 'hi' = 'en',
  limit = 8,
  kv?: KVNamespace,
  fallbackFeedUrl?: string
): Promise<LiveWireFeedItem[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery && !fallbackFeedUrl) return [];
  const cacheKey = `livewire:v2:${lang}:${await sha256Hex(`${cleanQuery}|${fallbackFeedUrl || ''}`)}`;
  if (kv) {
    try {
      const cached = await kv.get(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as LiveWireFeedItem[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, limit);
      }
    } catch {
      // Cache miss or corrupt JSON
    }
  }

  let mapped: LiveWireFeedItem[] = [];
  if (cleanQuery) {
    const mkt = lang === 'hi' ? 'hi-in' : 'en-in';
    const bingUrl = `https://www.bing.com/news/search?q=${encodeURIComponent(cleanQuery)}&format=rss&mkt=${mkt}`;
    mapped = await fetchRssUrlAsWire(bingUrl, limit);

    if (mapped.length === 0) {
      const hlParams = lang === 'hi' ? 'hl=hi&gl=IN&ceid=IN:hi' : 'hl=en-IN&gl=IN&ceid=IN:en';
      const gUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(cleanQuery)}&${hlParams}`;
      mapped = await fetchRssUrlAsWire(gUrl, limit);
    }
  }

  if (mapped.length === 0 && fallbackFeedUrl && validateOutboundUrl(fallbackFeedUrl).valid) {
    mapped = await fetchRssUrlAsWire(fallbackFeedUrl, limit);
  }

  if (kv && mapped.length > 0) {
    await kv.put(cacheKey, JSON.stringify(mapped), { expirationTtl: 1200 }).catch(() => {});
  }
  return mapped.slice(0, limit);
}

export async function fetchPermittedSource(source: NewsSourceRecord): Promise<FetchFeedResult> {
  const check = validateOutboundUrl(source.feed_url);
  if (!check.valid || !check.normalized) {
    throw new Error(`SSRF Guard blocked feed URL: ${check.reason}`);
  }

  const headers: Record<string, string> = {
    'User-Agent': 'T4GNewsBot/1.0 (+https://t4gnews.tools4genz.com/editorial-policy)',
    Accept: 'application/rss+xml, application/atom+xml, application/xml, application/json, text/xml;q=0.9',
  };
  if (source.etag) headers['If-None-Match'] = source.etag;
  if (source.last_modified) headers['If-Modified-Since'] = source.last_modified;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(check.normalized, { headers, signal: controller.signal });
    if (res.status === 304) {
      return {
        notModified: true,
        etag: source.etag,
        lastModified: source.last_modified,
        items: [],
      };
    }
    if (!res.ok) {
      throw new Error(`Feed fetch failed with HTTP ${res.status}`);
    }
    const text = await res.text();
    const items = await parseFeedPayload(text, source.source_type);
    return {
      notModified: false,
      etag: res.headers.get('etag'),
      lastModified: res.headers.get('last-modified'),
      items,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export function isNonNewsEvergreenUrl(url: string): boolean {
  try {
    const u = new URL(url);
    const p = u.pathname.toLowerCase();
    return (
      p.includes('/learning-resources/') ||
      p.includes('/beginners-guide-to-') ||
      p.includes('/aerodynamics-index/') ||
      p.includes('/k-12/') ||
      p.includes('/stem-engagement/')
    );
  } catch {
    return false;
  }
}

export function titleTokenSimilarity(a: string, b: string): number {
  const tok = (s: string) =>
    new Set(
      s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 2)
    );
  const setA = tok(a);
  const setB = tok(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  for (const w of setA) if (setB.has(w)) inter++;
  return inter / (setA.size + setB.size - inter);
}
