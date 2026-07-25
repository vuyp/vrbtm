/**
 * The complete Verbatim schema.
 *
 * Counters (like_count, follower_count, …) are denormalised and kept honest by
 * triggers rather than by application code — that way they can never drift, no
 * matter which code path writes to the tables.
 */
export const SCHEMA = /* sql */ `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id             TEXT PRIMARY KEY,
  handle         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name           TEXT NOT NULL,
  email          TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash  TEXT NOT NULL,
  bio            TEXT NOT NULL DEFAULT '',
  location       TEXT NOT NULL DEFAULT '',
  website        TEXT NOT NULL DEFAULT '',
  pronouns       TEXT NOT NULL DEFAULT '',
  verified       INTEGER NOT NULL DEFAULT 0,
  post_count     INTEGER NOT NULL DEFAULT 0,
  follower_count INTEGER NOT NULL DEFAULT 0,
  following_count INTEGER NOT NULL DEFAULT 0,
  created_at     INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS posts (
  id          TEXT PRIMARY KEY,
  author_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body        TEXT NOT NULL,
  reply_to_id TEXT REFERENCES posts(id) ON DELETE CASCADE,
  root_id     TEXT,
  quote_of_id TEXT REFERENCES posts(id) ON DELETE SET NULL,
  like_count   INTEGER NOT NULL DEFAULT 0,
  repost_count INTEGER NOT NULL DEFAULT 0,
  reply_count  INTEGER NOT NULL DEFAULT 0,
  quote_count  INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_posts_author  ON posts(author_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_reply   ON posts(reply_to_id);
CREATE INDEX IF NOT EXISTS idx_posts_root    ON posts(root_id);

CREATE TABLE IF NOT EXISTS likes (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id    TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, post_id)
);
CREATE INDEX IF NOT EXISTS idx_likes_post ON likes(post_id);
CREATE INDEX IF NOT EXISTS idx_likes_user ON likes(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS reposts (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id    TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, post_id)
);
CREATE INDEX IF NOT EXISTS idx_reposts_post ON reposts(post_id);
CREATE INDEX IF NOT EXISTS idx_reposts_user ON reposts(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id    TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, post_id)
);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON bookmarks(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS follows (
  follower_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   INTEGER NOT NULL,
  PRIMARY KEY (follower_id, following_id)
);
CREATE INDEX IF NOT EXISTS idx_follows_following ON follows(following_id);

CREATE TABLE IF NOT EXISTS post_tags (
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  tag     TEXT NOT NULL COLLATE NOCASE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (post_id, tag)
);
CREATE INDEX IF NOT EXISTS idx_post_tags_tag ON post_tags(tag, created_at DESC);

CREATE TABLE IF NOT EXISTS notifications (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actor_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  post_id    TEXT REFERENCES posts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  read_at    INTEGER
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);

-- ── Counter triggers ──────────────────────────────────────────────────────────

CREATE TRIGGER IF NOT EXISTS trg_like_ins AFTER INSERT ON likes BEGIN
  UPDATE posts SET like_count = like_count + 1 WHERE id = NEW.post_id;
END;
CREATE TRIGGER IF NOT EXISTS trg_like_del AFTER DELETE ON likes BEGIN
  UPDATE posts SET like_count = MAX(like_count - 1, 0) WHERE id = OLD.post_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_repost_ins AFTER INSERT ON reposts BEGIN
  UPDATE posts SET repost_count = repost_count + 1 WHERE id = NEW.post_id;
END;
CREATE TRIGGER IF NOT EXISTS trg_repost_del AFTER DELETE ON reposts BEGIN
  UPDATE posts SET repost_count = MAX(repost_count - 1, 0) WHERE id = OLD.post_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_follow_ins AFTER INSERT ON follows BEGIN
  UPDATE users SET following_count = following_count + 1 WHERE id = NEW.follower_id;
  UPDATE users SET follower_count  = follower_count  + 1 WHERE id = NEW.following_id;
END;
CREATE TRIGGER IF NOT EXISTS trg_follow_del AFTER DELETE ON follows BEGIN
  UPDATE users SET following_count = MAX(following_count - 1, 0) WHERE id = OLD.follower_id;
  UPDATE users SET follower_count  = MAX(follower_count  - 1, 0) WHERE id = OLD.following_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_post_ins AFTER INSERT ON posts BEGIN
  UPDATE users SET post_count = post_count + 1 WHERE id = NEW.author_id;
  UPDATE posts SET reply_count = reply_count + 1
    WHERE NEW.reply_to_id IS NOT NULL AND id = NEW.reply_to_id;
  UPDATE posts SET quote_count = quote_count + 1
    WHERE NEW.quote_of_id IS NOT NULL AND id = NEW.quote_of_id;
END;
CREATE TRIGGER IF NOT EXISTS trg_post_del AFTER DELETE ON posts BEGIN
  UPDATE users SET post_count = MAX(post_count - 1, 0) WHERE id = OLD.author_id;
  UPDATE posts SET reply_count = MAX(reply_count - 1, 0)
    WHERE OLD.reply_to_id IS NOT NULL AND id = OLD.reply_to_id;
  UPDATE posts SET quote_count = MAX(quote_count - 1, 0)
    WHERE OLD.quote_of_id IS NOT NULL AND id = OLD.quote_of_id;
END;
`;
