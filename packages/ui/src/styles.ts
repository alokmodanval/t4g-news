export const EDITORIAL_CSS = `
:root {
  --bg: #ffffff;
  --surface: #f7f8fa;
  --surface-elevated: #ffffff;
  --border: #e2e8f0;
  --navy: #0b1f3a;
  --navy-soft: #16335b;
  --accent: #b91c1c;
  --accent-blue: #1d4ed8;
  --text: #0f172a;
  --text-muted: #475569;
  --radius: 8px;
  --max-w: 1240px;
  --font-serif: 'Newsreader', Georgia, 'Times New Roman', serif;
  --font-sans: 'Inter', 'Noto Sans Devanagari', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}
[data-theme="dark"] {
  --bg: #0b1120;
  --surface: #111827;
  --surface-elevated: #1e293b;
  --border: #263244;
  --navy: #0f172a;
  --navy-soft: #1e3a5f;
  --accent: #ef4444;
  --accent-blue: #60a5fa;
  --text: #f1f5f9;
  --text-muted: #94a3b8;
}
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.65;
  overflow-x: hidden;
}
a { color: inherit; text-decoration: none; }
a:hover { color: var(--accent-blue); }
img { max-width: 100%; height: auto; display: block; }
.skip-link {
  position: absolute; left: -9999px; top: 0;
  background: var(--navy); color: #fff; padding: 8px 16px; z-index: 1000;
}
.skip-link:focus { left: 8px; top: 8px; }
.container { width: 100%; max-width: var(--max-w); margin: 0 auto; padding: 0 16px; }
.topbar {
  background: var(--navy); color: #e2e8f0; font-size: 13px;
  border-bottom: 1px solid rgba(255,255,255,0.1);
}
.topbar-inner {
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; padding: 7px 0; flex-wrap: wrap;
}
.topbar a { color: #cbd5e1; }
.topbar a:hover { color: #fff; text-decoration: underline; }
.site-header {
  position: sticky; top: 0; z-index: 50;
  background: var(--bg); border-bottom: 1px solid var(--border);
}
.header-main {
  display: flex; align-items: center; justify-content: space-between;
  gap: 16px; padding: 14px 0;
}
.brand { display: flex; align-items: baseline; gap: 10px; }
.brand-mark {
  font-family: var(--font-serif); font-size: 28px; font-weight: 800;
  letter-spacing: -0.03em; color: var(--text);
}
.brand-mark span { color: var(--accent); }
.brand-tag { font-size: 12px; color: var(--text-muted); display: none; }
@media (min-width: 768px) { .brand-tag { display: inline; } }
.header-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 8px 14px; border-radius: var(--radius); font-size: 14px; font-weight: 600;
  border: 1px solid var(--border); background: var(--surface-elevated); color: var(--text);
  cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease;
}
.btn:hover { background: var(--surface); border-color: var(--text-muted); }
.btn-primary { background: var(--navy); color: #fff; border-color: var(--navy); }
.btn-primary:hover { background: var(--navy-soft); color: #fff; }
.btn-accent { background: var(--accent); color: #fff; border-color: var(--accent); }
.cat-nav {
  border-top: 1px solid var(--border);
  overflow-x: auto; scrollbar-width: none;
}
.cat-nav::-webkit-scrollbar { display: none; }
.cat-nav-list {
  display: flex; align-items: center; gap: 20px; padding: 10px 0;
  white-space: nowrap; font-size: 14px; font-weight: 600;
}
.breaking-bar {
  background: #fef2f2; color: #991b1b; border-bottom: 1px solid #fecaca;
  font-size: 14px; padding: 8px 0;
}
[data-theme="dark"] .breaking-bar { background: #3b1116; color: #fecaca; border-color: #7f1d1d; }
.breaking-pill {
  display: inline-block; background: var(--accent); color: #fff;
  font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em;
  padding: 2px 8px; border-radius: 4px; margin-right: 10px;
}
.grid-hero { display: grid; grid-template-columns: 1fr; gap: 24px; margin: 24px 0 36px; }
@media (min-width: 960px) { .grid-hero { grid-template-columns: 2fr 1fr; } }
.grid-cards { display: grid; grid-template-columns: 1fr; gap: 20px; }
@media (min-width: 640px) { .grid-cards { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .grid-cards { grid-template-columns: repeat(3, 1fr); } }
.card {
  background: var(--surface-elevated); border: 1px solid var(--border);
  border-radius: var(--radius); overflow: hidden; display: flex; flex-direction: column;
}
.card-body { padding: 16px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
.card-cat {
  font-size: 12px; font-weight: 700; text-transform: uppercase;
  letter-spacing: 0.05em; color: var(--accent);
}
.card-title {
  font-family: var(--font-serif); font-size: 20px; font-weight: 700;
  line-height: 1.3; margin: 0;
}
.lead-title { font-size: clamp(26px, 3.2vw, 38px); line-height: 1.18; }
.card-summary { font-size: 14px; color: var(--text-muted); margin: 0; }
.card-meta { font-size: 12px; color: var(--text-muted); margin-top: auto; padding-top: 8px; }
.section-head {
  display: flex; align-items: baseline; justify-content: space-between;
  border-bottom: 2px solid var(--navy); padding-bottom: 8px; margin: 32px 0 18px;
}
[data-theme="dark"] .section-head { border-bottom-color: var(--accent-blue); }
.section-head h2 { font-family: var(--font-serif); font-size: 22px; margin: 0; }
.article-wrap { max-width: 780px; margin: 28px auto 48px; }
.article-body { font-size: var(--reader-font-size, 18px); line-height: 1.78; }
.article-body h2 { font-family: var(--font-serif); font-size: 26px; margin: 28px 0 12px; }
.article-body p { margin: 0 0 18px; }
.callout {
  background: var(--surface); border-left: 4px solid var(--navy);
  padding: 16px 20px; border-radius: 0 var(--radius) var(--radius) 0; margin: 20px 0;
}
.disclosure {
  font-size: 13px; color: var(--text-muted); background: var(--surface);
  border: 1px solid var(--border); padding: 12px 16px; border-radius: var(--radius); margin: 20px 0;
}
.reading-progress {
  position: fixed; top: 0; left: 0; height: 3px; width: 0;
  background: var(--accent); z-index: 100; transition: width 0.1s linear;
}
.empty-state {
  background: var(--surface); border: 1px dashed var(--border);
  border-radius: var(--radius); padding: 32px 24px; text-align: center; color: var(--text-muted);
}
.site-footer {
  background: var(--navy); color: #cbd5e1; margin-top: 56px; padding: 40px 0 28px;
  font-size: 14px;
}
.footer-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 28px; }
.site-footer h3 { color: #fff; font-size: 15px; margin: 0 0 12px; }
.site-footer ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
.site-footer a:hover { color: #fff; text-decoration: underline; }
.input, .select, .textarea {
  width: 100%; padding: 10px 12px; border: 1px solid var(--border);
  border-radius: var(--radius); background: var(--bg); color: var(--text); font: inherit;
}
.badge {
  display: inline-block; padding: 2px 8px; border-radius: 999px;
  font-size: 12px; font-weight: 600; background: var(--surface); border: 1px solid var(--border);
}
.table-wrap { overflow-x: auto; }
table.editorial-table { width: 100%; border-collapse: collapse; font-size: 14px; }
table.editorial-table th, table.editorial-table td {
  padding: 10px 12px; border-bottom: 1px solid var(--border); text-align: left;
}
table.editorial-table th { background: var(--surface); font-weight: 700; }
`;
