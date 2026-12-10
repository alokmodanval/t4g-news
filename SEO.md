# SEO, GEO, AEO & Google News Guide

- **Full SSR:** Every public page returns semantic HTML from Cloudflare Pages Functions—zero client-side-only shells.
- **Dynamic Sitemaps:** `/sitemap.xml` (index), `/news-sitemap.xml` (strict 48-hour Google News window), `/sitemap-articles.xml`, `/sitemap-categories.xml`, `/sitemap-pages.xml`, `/sitemap-ebooks.xml`, `/sitemap-novels.xml`.
- **Structured Data:** `NewsArticle`, `NewsMediaOrganization`, `WebSite` (SearchAction), `BreadcrumbList`, and eligible `FAQPage` JSON-LD.
- **Multilingual:** English (`/`) and Hindi (`/hi`, `/hi/news/:slug`) with `hreflang="en-IN"`, `hreflang="hi-IN"`, and `x-default`.
- **GEO/AEO/AGO:** Key takeaways, direct factual summaries, contextual explainers, primary-source citations, `/llms.txt`, and explicit crawler rules in `/robots.txt`.
