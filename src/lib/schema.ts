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
  pinned_post_id TEXT,
  onboarded_at   INTEGER,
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
  -- Who may reply: everyone · followed (people the author follows) · mentioned.
  reply_policy TEXT NOT NULL DEFAULT 'everyone',
  -- Set the first time a post is revised; drives the "Edited" affordance.
  edited_at   INTEGER,
  -- Position within a self-authored thread (1-based); NULL for standalone posts.
  thread_index INTEGER,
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

-- Every superseded version of a post body, newest last. A post that has never
-- been revised has no rows here, so the history view is honest by construction.
CREATE TABLE IF NOT EXISTS post_edits (
  id         TEXT PRIMARY KEY,
  post_id    TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  body       TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_post_edits_post ON post_edits(post_id, created_at DESC);

-- ── Polls ─────────────────────────────────────────────────────────────────────
-- A poll is an attachment to a post rather than a kind of post, so every feed,
-- thread and search path keeps working without knowing polls exist.

CREATE TABLE IF NOT EXISTS polls (
  post_id    TEXT PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
  closes_at  INTEGER NOT NULL,
  vote_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS poll_options (
  id         TEXT PRIMARY KEY,
  post_id    TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  position   INTEGER NOT NULL,
  label      TEXT NOT NULL,
  vote_count INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_poll_options_post ON poll_options(post_id, position);

CREATE TABLE IF NOT EXISTS poll_votes (
  post_id    TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  option_id  TEXT NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (post_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_poll_votes_option ON poll_votes(option_id);

-- ── Moderation ────────────────────────────────────────────────────────────────
-- Muting is one-directional and quiet: their posts leave your feeds, they are
-- never told. Blocking is mutual and total — neither of you sees the other.

CREATE TABLE IF NOT EXISTS mutes (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  muted_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, muted_id)
);

CREATE TABLE IF NOT EXISTS blocks (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, blocked_id)
);
CREATE INDEX IF NOT EXISTS idx_blocks_blocked ON blocks(blocked_id);

-- Following a topic is following a subject rather than a person — it feeds the
-- home timeline the same way a follow does.
CREATE TABLE IF NOT EXISTS topic_follows (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tag        TEXT NOT NULL COLLATE NOCASE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, tag)
);
CREATE INDEX IF NOT EXISTS idx_topic_follows_tag ON topic_follows(tag);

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
  -- A deleted post can't stay pinned to a profile.
  UPDATE users SET pinned_post_id = NULL WHERE pinned_post_id = OLD.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_vote_ins AFTER INSERT ON poll_votes BEGIN
  UPDATE poll_options SET vote_count = vote_count + 1 WHERE id = NEW.option_id;
  UPDATE polls SET vote_count = vote_count + 1 WHERE post_id = NEW.post_id;
END;
CREATE TRIGGER IF NOT EXISTS trg_vote_del AFTER DELETE ON poll_votes BEGIN
  UPDATE poll_options SET vote_count = MAX(vote_count - 1, 0) WHERE id = OLD.option_id;
  UPDATE polls SET vote_count = MAX(vote_count - 1, 0) WHERE post_id = OLD.post_id;
END;
`;

/**
 * Full-text search.
 *
 * Kept apart from SCHEMA because FTS5 is a compile-time option: if the SQLite
 * this runs against was built without it, search falls back to LIKE rather
 * than the whole database refusing to open.
 *
 * The index is a standalone table (not `content=posts`) because post ids are
 * TEXT and external-content FTS needs an INTEGER rowid to shadow.
 */
export const FTS_SCHEMA = /* sql */ `
CREATE VIRTUAL TABLE IF NOT EXISTS posts_fts USING fts5(
  post_id UNINDEXED,
  body,
  tokenize = 'unicode61 remove_diacritics 2'
);

CREATE TRIGGER IF NOT EXISTS trg_fts_ins AFTER INSERT ON posts BEGIN
  INSERT INTO posts_fts (post_id, body) VALUES (NEW.id, NEW.body);
END;
CREATE TRIGGER IF NOT EXISTS trg_fts_upd AFTER UPDATE OF body ON posts BEGIN
  UPDATE posts_fts SET body = NEW.body WHERE post_id = NEW.id;
END;
CREATE TRIGGER IF NOT EXISTS trg_fts_del AFTER DELETE ON posts BEGIN
  DELETE FROM posts_fts WHERE post_id = OLD.id;
END;
`;
