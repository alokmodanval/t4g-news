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
  --radius: 10px;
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
  padding-bottom: 72px;
}
@media (min-width: 768px) { body { padding-bottom: 0; } }
a { color: inherit; text-decoration: none; }
a:hover { color: var(--accent-blue); }
img { max-width: 100%; height: auto; display: block; }
.skip-link {
  position: absolute; left: -9999px; top: 0;
  background: var(--navy); color: #fff; padding: 8px 16px; z-index: 1000;
}
.skip-link:focus { left: 8px; top: 8px; }
.container { width: 100%; max-width: var(--max-w); margin: 0 auto; padding: 0 16px; }

/* Top utility bar (desktop/tablet) */
.topbar {
  display: none;
  background: var(--navy); color: #e2e8f0; font-size: 12.5px;
  border-bottom: 1px solid rgba(255,255,255,0.1);
}
@media (min-width: 768px) { .topbar { display: block; } }
.topbar-inner {
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; padding: 7px 16px; flex-wrap: wrap;
}
.topbar a { color: #cbd5e1; }
.topbar a:hover { color: #fff; text-decoration: underline; }

/* Compact Sticky Header */
.site-header {
  position: sticky; top: 0; z-index: 60;
  background: var(--bg); border-bottom: 1px solid var(--border);
  box-shadow: 0 1px 6px rgba(15, 23, 42, 0.05);
}
.header-main {
  display: flex; align-items: center; justify-content: space-between;
  gap: 10px; padding: 10px 0; min-height: 54px;
}
@media (min-width: 960px) { .header-main { padding: 12px 0; } }
.header-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
.brand { display: flex; align-items: baseline; gap: 10px; white-space: nowrap; }
.brand-mark {
  font-family: var(--font-serif); font-size: 24px; font-weight: 800;
  letter-spacing: -0.03em; color: var(--text); line-height: 1;
}
@media (min-width: 768px) { .brand-mark { font-size: 28px; } }
.brand-mark span { color: var(--accent); }
.brand-tag { font-size: 12px; color: var(--text-muted); display: none; }
@media (min-width: 1024px) { .brand-tag { display: inline; } }

.header-actions-desktop { display: none; align-items: center; gap: 8px; }
@media (min-width: 960px) { .header-actions-desktop { display: flex; } #menu-open-btn { display: none; } }
.header-actions-mobile { display: flex; align-items: center; gap: 6px; }
@media (min-width: 960px) { .header-actions-mobile { display: none; } }

.icon-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  min-width: 36px; height: 36px; padding: 0 10px; position: relative;
  border-radius: var(--radius); border: 1px solid var(--border);
  background: var(--surface-elevated); color: var(--text);
  font-size: 13px; font-weight: 600; cursor: pointer;
}
.icon-btn:hover { background: var(--surface); }
.notif-badge {
  position: absolute; top: -5px; right: -5px;
  min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px;
  background: var(--accent); color: #fff; font-size: 10.5px; font-weight: 700;
  display: none; align-items: center; justify-content: center; line-height: 1;
}
.notif-panel {
  display: none; position: fixed; right: 12px; top: 62px; z-index: 95;
  width: min(370px, calc(100vw - 24px)); max-height: 78vh; overflow-y: auto;
  background: var(--surface-elevated); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 14px;
  box-shadow: 0 16px 40px rgba(2, 6, 23, 0.25);
}
.notif-panel.open { display: block; }

.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 8px 14px; border-radius: var(--radius); font-size: 14px; font-weight: 600;
  border: 1px solid var(--border); background: var(--surface-elevated); color: var(--text);
  cursor: pointer; transition: background 0.15s ease, border-color 0.15s ease;
  white-space: nowrap;
}
.btn:hover { background: var(--surface); border-color: var(--text-muted); }
.btn-sm { padding: 6px 10px; font-size: 13px; }
.btn-primary { background: var(--navy); color: #fff; border-color: var(--navy); }
.btn-primary:hover { background: var(--navy-soft); color: #fff; }
.btn-accent { background: var(--accent); color: #fff; border-color: var(--accent); }
[data-theme="dark"] .btn-primary { background: var(--accent-blue); border-color: var(--accent-blue); color: #0b1120; }
[data-theme="dark"] .btn-primary:hover { opacity: 0.9; }

/* Mobile Search Dropdown */
.mobile-search-bar {
  display: none; padding: 0 0 10px; border-top: 1px solid var(--border); padding-top: 10px;
}
.mobile-search-bar.open { display: block; }
@media (min-width: 960px) { .mobile-search-bar { display: none !important; } }

/* Category Navigation */
.cat-nav {
  display: none;
  border-top: 1px solid var(--border);
  position: relative;
}
@media (min-width: 768px) { .cat-nav { display: block; } }
.cat-nav-list {
  display: flex; align-items: center; justify-content: space-between;
  gap: 14px; padding: 9px 0; font-size: 13.5px; font-weight: 600; flex-wrap: wrap;
}
.cat-nav-links { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.cat-nav-links a:hover, .cat-nav-links a.active { color: var(--accent); }
.more-menu { position: relative; }
.more-dropdown {
  display: none; position: absolute; right: 0; top: calc(100% + 6px); z-index: 80;
  background: var(--surface-elevated); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 12px; width: 320px;
  box-shadow: 0 12px 30px rgba(0,0,0,0.16);
}
.more-dropdown.open { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.more-dropdown a { font-size: 13px; padding: 4px 6px; border-radius: 6px; }
.more-dropdown a:hover { background: var(--surface); }

/* Mobile Quick Pill Strip */
.mobile-pill-strip {
  display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none;
  padding: 8px 0; border-top: 1px solid var(--border);
}
.mobile-pill-strip::-webkit-scrollbar { display: none; }
@media (min-width: 768px) { .mobile-pill-strip { display: none; } }
.nav-pill {
  flex: 0 0 auto; padding: 4px 11px; border-radius: 999px;
  font-size: 12.5px; font-weight: 600; background: var(--surface);
  border: 1px solid var(--border); color: var(--text); white-space: nowrap;
}
.nav-pill.live-pill { color: var(--accent); border-color: rgba(185,28,28,0.35); }

/* Mobile Slide-Out Drawer */
.drawer-backdrop {
  display: none; position: fixed; inset: 0; background: rgba(2, 6, 23, 0.55); z-index: 90;
}
.drawer-backdrop.open { display: block; }
.mobile-drawer {
  position: fixed; top: 0; left: 0; bottom: 0; width: min(320px, 86vw);
  background: var(--bg); color: var(--text); z-index: 100;
  transform: translateX(-105%); transition: transform 0.22s ease;
  display: flex; flex-direction: column; overflow-y: auto;
  border-right: 1px solid var(--border);
  padding: 16px;
}
.mobile-drawer.open { transform: translateX(0); }
.drawer-section-title {
  font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em;
  color: var(--text-muted); margin: 16px 0 8px;
}
.drawer-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.drawer-link {
  display: flex; align-items: center; padding: 8px 10px; border-radius: 8px;
  font-size: 13.5px; font-weight: 600; background: var(--surface); border: 1px solid var(--border);
}

/* Mobile Bottom Nav */
.mobile-bottom-nav {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 70;
  background: var(--bg); border-top: 1px solid var(--border);
  display: grid; grid-template-columns: repeat(5, 1fr);
  padding: 6px 4px calc(6px + env(safe-area-inset-bottom));
  box-shadow: 0 -2px 10px rgba(15, 23, 42, 0.06);
}
@media (min-width: 768px) { .mobile-bottom-nav { display: none; } }
.bottom-nav-item {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 2px; font-size: 11px; font-weight: 600; color: var(--text-muted);
  background: none; border: none; padding: 4px 2px; cursor: pointer; font-family: inherit;
}
.bottom-nav-item.active, .bottom-nav-item:hover { color: var(--accent); }

/* Breaking Ticker */
.breaking-bar {
  background: #fef2f2; color: #991b1b; border-bottom: 1px solid #fecaca;
  font-size: 13.5px; padding: 8px 0;
}
[data-theme="dark"] .breaking-bar { background: #3b1116; color: #fecaca; border-color: #7f1d1d; }
.breaking-inner { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.breaking-main { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1; }
.breaking-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 700; }
.breaking-pill {
  display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0;
  background: var(--accent); color: #fff; font-size: 11px; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.05em; padding: 2px 8px; border-radius: 4px;
}
.live-dot {
  display: inline-block; width: 7px; height: 7px; border-radius: 50%;
  background: currentColor; animation: pulseDot 1.4s infinite;
}
@keyframes pulseDot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.8); }
}

/* Macro Pulse Bar */
.macro-bar {
  margin: 16px 0 8px; background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius); padding: 12px 14px;
  display: flex; flex-direction: column; gap: 12px;
}
@media (min-width: 900px) {
  .macro-bar { flex-direction: row; align-items: center; justify-content: space-between; }
}
.macro-grid {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px; flex: 1;
}
.macro-item {
  display: flex; flex-direction: column; gap: 2px;
  padding: 8px 12px; border-radius: 8px;
  background: var(--surface-elevated); border: 1px solid var(--border);
}
.macro-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); }
.macro-value { font-size: 20px; font-weight: 800; color: var(--text); line-height: 1.2; }
.macro-source { font-size: 11px; color: var(--accent-blue); }

/* Grids & Cards */
.grid-hero { display: grid; grid-template-columns: 1fr; gap: 20px; margin: 18px 0 32px; }
@media (min-width: 960px) { .grid-hero { grid-template-columns: 2fr 1fr; gap: 24px; } }
.grid-cards { display: grid; grid-template-columns: 1fr; gap: 18px; }
@media (min-width: 640px) { .grid-cards { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .grid-cards { grid-template-columns: repeat(3, 1fr); } }
.card {
  background: var(--surface-elevated); border: 1px solid var(--border);
  border-radius: var(--radius); overflow: hidden; display: flex; flex-direction: column;
}
.card-media { position: relative; width: 100%; aspect-ratio: 16 / 9; overflow: hidden; background: var(--surface); }
.card-media img { width: 100%; height: 100%; object-fit: cover; }
.card-cover-fallback {
  width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between;
  padding: 16px; color: #f8fafc;
  background: linear-gradient(135deg, #0b1f3a 0%, #1e3a5f 55%, #7f1d1d 100%);
}
.card-cover-fallback .cover-kicker {
  font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em;
  opacity: 0.85;
}
.card-cover-fallback .cover-brand {
  font-family: var(--font-serif); font-size: 15px; font-weight: 800; opacity: 0.9;
}
.card-body { padding: 15px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
.card-cat {
  font-size: 11.5px; font-weight: 700; text-transform: uppercase;
  letter-spacing: 0.05em; color: var(--accent);
}
.card-title {
  font-family: var(--font-serif); font-size: 19px; font-weight: 700;
  line-height: 1.3; margin: 0;
}
.lead-title { font-size: clamp(24px, 3.2vw, 36px); line-height: 1.18; }
.card-summary { font-size: 14px; color: var(--text-muted); margin: 0; }
.card-meta { font-size: 12px; color: var(--text-muted); margin-top: auto; padding-top: 6px; }
.section-head {
  display: flex; align-items: baseline; justify-content: space-between; gap: 12px;
  border-bottom: 2px solid var(--navy); padding-bottom: 8px; margin: 30px 0 18px;
}
[data-theme="dark"] .section-head { border-bottom-color: var(--accent-blue); }
.section-head h2 { font-family: var(--font-serif); font-size: 21px; margin: 0; }
.section-head a { font-size: 13.5px; font-weight: 600; color: var(--accent-blue); white-space: nowrap; }

/* Article Reader */
.article-wrap { max-width: 780px; margin: 22px auto 44px; }
.article-body { font-size: var(--reader-font-size, 18px); line-height: 1.78; overflow-wrap: break-word; }
.article-body h2 { font-family: var(--font-serif); font-size: 24px; margin: 26px 0 12px; }
.article-body p { margin: 0 0 18px; }
.callout {
  background: var(--surface); border-left: 4px solid var(--navy);
  padding: 16px 18px; border-radius: 0 var(--radius) var(--radius) 0; margin: 20px 0;
}
[data-theme="dark"] .callout { border-left-color: var(--accent-blue); }
.disclosure {
  font-size: 13px; color: var(--text-muted); background: var(--surface);
  border: 1px solid var(--border); padding: 12px 16px; border-radius: var(--radius); margin: 20px 0;
}
.reading-progress {
  position: fixed; top: 0; left: 0; height: 3px; width: 0;
  background: var(--accent); z-index: 120; transition: width 0.1s linear;
}
.empty-state {
  background: var(--surface); border: 1px dashed var(--border);
  border-radius: var(--radius); padding: 28px 20px; text-align: center; color: var(--text-muted);
}

/* Pills, Tabs, Pagination */
.pill-row { display: flex; gap: 8px; flex-wrap: wrap; margin: 14px 0 20px; }
.pill-btn {
  padding: 6px 12px; border-radius: 999px; font-size: 13px; font-weight: 600;
  border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer;
}
.pill-btn.active { background: var(--navy); color: #fff; border-color: var(--navy); }
[data-theme="dark"] .pill-btn.active { background: var(--accent-blue); color: #0b1120; border-color: var(--accent-blue); }
.pagination {
  display: flex; align-items: center; justify-content: center; gap: 12px; margin: 28px 0;
}

/* Live Wire Timeline */
.live-item {
  border-left: 3px solid var(--border); padding: 4px 0 18px 18px; position: relative;
}
.live-item.is-breaking { border-left-color: var(--accent); }
.live-item::before {
  content: ''; position: absolute; left: -7px; top: 8px; width: 11px; height: 11px;
  border-radius: 50%; background: var(--border); border: 2px solid var(--bg);
}
.live-item.is-breaking::before { background: var(--accent); }

/* Footer */
.site-footer {
  background: var(--navy); color: #cbd5e1; margin-top: 52px; padding: 36px 0 28px;
  font-size: 14px;
}
.footer-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 26px; }
.site-footer h3 { color: #fff; font-size: 15px; margin: 0 0 12px; }
.site-footer ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
.site-footer a:hover { color: #fff; text-decoration: underline; }

/* Inputs & Tables */
.input, .select, .textarea {
  width: 100%; padding: 10px 12px; border: 1px solid var(--border);
  border-radius: var(--radius); background: var(--bg); color: var(--text); font: inherit;
}
.badge {
  display: inline-block; padding: 2px 9px; border-radius: 999px;
  font-size: 12px; font-weight: 600; background: var(--surface); border: 1px solid var(--border);
}
.table-wrap { overflow-x: auto; }
table.editorial-table { width: 100%; border-collapse: collapse; font-size: 14px; }
table.editorial-table th, table.editorial-table td {
  padding: 10px 12px; border-bottom: 1px solid var(--border); text-align: left;
}
table.editorial-table th { background: var(--surface); font-weight: 700; }
`;
