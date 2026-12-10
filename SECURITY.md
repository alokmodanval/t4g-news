# Security Architecture

- **Zero Frontend Secrets:** `GEMINI_API_KEY` and `SESSION_SECRET` exist strictly in server-side Cloudflare bindings/secrets.
- **SSRF Protection:** `packages/security` blocks `localhost`, private RFC1918 IP ranges, link-local, IPv6 ULA, and cloud metadata endpoints (`169.254.169.254`) before any outbound feed fetch.
- **Prompt Injection Defense:** External RSS/web text is isolated inside `<UNTRUSTED_SOURCE_DATA>` tags and validated against strict output schemas + HTML sanitization (`sanitizeHtml`).
- **Authentication & RBAC:** Web Crypto PBKDF2-SHA256 (100k iterations), `HttpOnly; Secure; SameSite=Lax` session cookies, KV rate limiting on login/newsletter, and role-based permissions (`admin`, `editor`, `author`, `reviewer`, `reader`).
- **OWASP Headers:** HSTS, CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, and `Permissions-Policy`.
