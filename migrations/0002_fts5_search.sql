-- T4G News — D1 FTS5 Full-Text Search (Migration 0002)
CREATE VIRTUAL TABLE IF NOT EXISTS articles_fts USING fts5(
  article_id UNINDEXED,
  headline,
  subheading,
  summary,
  body_text,
  language UNINDEXED,
  tokenize = 'unicode61'
);

CREATE TRIGGER IF NOT EXISTS articles_ai AFTER INSERT ON articles BEGIN
  INSERT INTO articles_fts(article_id, headline, subheading, summary, body_text, language)
  VALUES (new.id, new.headline, new.subheading, new.summary, new.body_html, new.language);
END;

CREATE TRIGGER IF NOT EXISTS articles_ad AFTER DELETE ON articles BEGIN
  DELETE FROM articles_fts WHERE article_id = old.id;
END;

CREATE TRIGGER IF NOT EXISTS articles_au AFTER UPDATE ON articles BEGIN
  DELETE FROM articles_fts WHERE article_id = old.id;
  INSERT INTO articles_fts(article_id, headline, subheading, summary, body_text, language)
  VALUES (new.id, new.headline, new.subheading, new.summary, new.body_html, new.language);
END;
