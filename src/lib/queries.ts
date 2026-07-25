import "server-only";

import { db } from "./db";
import type {
  FeedPost,
  Notification,
  NotificationType,
  Trend,
  User,
  UserCard,
} from "./types";

export const PAGE_SIZE = 20;

const USER_COLUMNS = `id, handle, name, bio, location, website, pronouns,
  verified, post_count, follower_count, following_count, created_at`;

/**
 * Every post list in the product funnels through this one projection, so a post
 * looks and behaves identically whether it appears in a feed, a thread, a
 * profile, search results or bookmarks.
 *
 * `src` is a CTE that yields (post_id, sort_key, reposter_id) and does its own
 * ORDER BY / LIMIT — narrowing before the joins rather than after.
 */
const HYDRATE = /* sql */ `
SELECT
  p.id, p.author_id, p.body, p.reply_to_id, p.root_id, p.quote_of_id,
  p.like_count, p.repost_count, p.reply_count, p.quote_count, p.created_at,
  a.handle AS a_handle, a.name AS a_name, a.bio AS a_bio, a.location AS a_location,
  a.website AS a_website, a.pronouns AS a_pronouns, a.verified AS a_verified,
  a.post_count AS a_post_count, a.follower_count AS a_follower_count,
  a.following_count AS a_following_count, a.created_at AS a_created_at,
  q.id AS q_id, q.body AS q_body, q.created_at AS q_created_at,
  qa.id AS qa_id, qa.handle AS qa_handle, qa.name AS qa_name, qa.verified AS qa_verified,
  rpa.handle AS reply_to_handle,
  rb.handle AS rb_handle, rb.name AS rb_name,
  EXISTS(SELECT 1 FROM likes     x WHERE x.post_id = p.id AND x.user_id = @viewer) AS liked,
  EXISTS(SELECT 1 FROM reposts   x WHERE x.post_id = p.id AND x.user_id = @viewer) AS reposted,
  EXISTS(SELECT 1 FROM bookmarks x WHERE x.post_id = p.id AND x.user_id = @viewer) AS bookmarked,
  EXISTS(SELECT 1 FROM follows   f WHERE f.follower_id = @viewer
                                    AND f.following_id = p.author_id) AS following_author
FROM src s
JOIN posts p       ON p.id  = s.post_id
JOIN users a       ON a.id  = p.author_id
LEFT JOIN posts q  ON q.id  = p.quote_of_id
LEFT JOIN users qa ON qa.id = q.author_id
LEFT JOIN posts rp ON rp.id = p.reply_to_id
LEFT JOIN users rpa ON rpa.id = rp.author_id
LEFT JOIN users rb ON rb.id = s.reposter_id
`;

type Row = Record<string, string | number | null>;

function hydrate(row: Row): FeedPost {
  return {
    id: row.id as string,
    author_id: row.author_id as string,
    body: row.body as string,
    reply_to_id: row.reply_to_id as string | null,
    root_id: row.root_id as string | null,
    quote_of_id: row.quote_of_id as string | null,
    like_count: row.like_count as number,
    repost_count: row.repost_count as number,
    reply_count: row.reply_count as number,
    quote_count: row.quote_count as number,
    created_at: row.created_at as number,
    author: {
      id: row.author_id as string,
      handle: row.a_handle as string,
      name: row.a_name as string,
      bio: row.a_bio as string,
      location: row.a_location as string,
      website: row.a_website as string,
      pronouns: row.a_pronouns as string,
      verified: row.a_verified as number,
      post_count: row.a_post_count as number,
      follower_count: row.a_follower_count as number,
      following_count: row.a_following_count as number,
      created_at: row.a_created_at as number,
    },
    liked: !!row.liked,
    reposted: !!row.reposted,
    bookmarked: !!row.bookmarked,
    following_author: !!row.following_author,
    reply_to_handle: (row.reply_to_handle as string | null) ?? null,
    quoted: row.q_id
      ? {
          id: row.q_id as string,
          body: row.q_body as string,
          created_at: row.q_created_at as number,
          author: {
            id: row.qa_id as string,
            handle: row.qa_handle as string,
            name: row.qa_name as string,
            verified: row.qa_verified as number,
          },
        }
      : null,
    reposted_by: row.rb_handle
      ? { handle: row.rb_handle as string, name: row.rb_name as string }
      : null,
  };
}

type Params = Record<string, string | number | null>;

function selectPosts(src: string, params: Params, ascending = false): FeedPost[] {
  const sql = `WITH src AS (${src}) ${HYDRATE}
    ORDER BY s.sort_key ${ascending ? "ASC" : "DESC"}, p.id ${ascending ? "ASC" : "DESC"}`;
  return (db.prepare(sql).all(params) as Row[]).map(hydrate);
}

const page = (limit: number, offset: number) => ({
  limit: limit + 1, // one extra row tells us whether another page exists
  offset,
});

/** Trim the probe row and report whether more results are waiting. */
function paginate(rows: FeedPost[], limit: number) {
  const hasMore = rows.length > limit;
  return { posts: hasMore ? rows.slice(0, limit) : rows, hasMore };
}

// ── Feeds ────────────────────────────────────────────────────────────────────

export type FeedMode = "for-you" | "following" | "latest";

export function getFeed(opts: {
  viewerId: string;
  mode: FeedMode;
  limit?: number;
  offset?: number;
}) {
  const limit = opts.limit ?? PAGE_SIZE;
  const offset = opts.offset ?? 0;
  const viewer = opts.viewerId;

  if (opts.mode === "following") {
    const src = /* sql */ `
      SELECT p.id AS post_id, p.created_at AS sort_key, NULL AS reposter_id
        FROM posts p
       WHERE p.reply_to_id IS NULL
         AND (p.author_id = @viewer
              OR p.author_id IN (SELECT following_id FROM follows WHERE follower_id = @viewer))
      UNION ALL
      SELECT r.post_id, r.created_at, r.user_id
        FROM reposts r JOIN posts rp ON rp.id = r.post_id
       WHERE r.user_id <> @viewer
         AND r.user_id IN (SELECT following_id FROM follows WHERE follower_id = @viewer)
         AND rp.author_id <> @viewer
      ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;
    return paginate(selectPosts(src, { viewer, ...page(limit, offset) }), limit);
  }

  if (opts.mode === "latest") {
    const src = /* sql */ `
      SELECT id AS post_id, created_at AS sort_key, NULL AS reposter_id
        FROM posts WHERE reply_to_id IS NULL
       ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;
    return paginate(selectPosts(src, { viewer, ...page(limit, offset) }), limit);
  }

  // For You: engagement with a quadratic time decay, nudged toward accounts the
  // viewer already follows so the feed feels personal from the first session.
  const src = /* sql */ `
    SELECT id AS post_id, NULL AS reposter_id,
      (like_count * 3.0 + repost_count * 5.0 + reply_count * 4.0 + quote_count * 4.0 + 12.0)
      * (CASE WHEN author_id = @viewer THEN 1.6
              WHEN author_id IN (SELECT following_id FROM follows WHERE follower_id = @viewer)
              THEN 2.2 ELSE 1.0 END)
      / (((@now - created_at) / 3600000.0 + 2.0) * ((@now - created_at) / 3600000.0 + 2.0))
      AS sort_key
      FROM posts WHERE reply_to_id IS NULL
     ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;
  return paginate(
    selectPosts(src, { viewer, now: Date.now(), ...page(limit, offset) }, false),
    limit,
  );
}

/**
 * Posts that have landed in a feed since a timestamp, excluding the viewer's
 * own — those already appear instantly via the client-side post stream, so
 * counting them would make the "new posts" pill lie.
 */
export function countPostsSince(opts: {
  viewerId: string;
  mode: FeedMode;
  since: number;
}): number {
  const scope =
    opts.mode === "following"
      ? `AND author_id IN (SELECT following_id FROM follows WHERE follower_id = @viewer)`
      : "";
  const row = db
    .prepare(
      `SELECT COUNT(*) AS n FROM posts
        WHERE reply_to_id IS NULL
          AND created_at > @since
          AND author_id <> @viewer
          ${scope}`,
    )
    .get({ viewer: opts.viewerId, since: opts.since }) as { n: number };
  return row.n;
}

// ── Single posts and threads ─────────────────────────────────────────────────

export function getPost(postId: string, viewerId: string): FeedPost | null {
  const src = `SELECT id AS post_id, created_at AS sort_key, NULL AS reposter_id
                 FROM posts WHERE id = @post`;
  return selectPosts(src, { viewer: viewerId, post: postId })[0] ?? null;
}

/** The chain of parents above a post, oldest first. */
export function getAncestors(postId: string, viewerId: string): FeedPost[] {
  const src = /* sql */ `
    WITH RECURSIVE chain(id, depth) AS (
      SELECT reply_to_id, 1 FROM posts WHERE id = @post AND reply_to_id IS NOT NULL
      UNION ALL
      SELECT p.reply_to_id, chain.depth + 1
        FROM posts p JOIN chain ON p.id = chain.id
       WHERE p.reply_to_id IS NOT NULL AND chain.depth < 24
    )
    SELECT c.id AS post_id, -c.depth AS sort_key, NULL AS reposter_id
      FROM chain c WHERE c.id IS NOT NULL`;
  return selectPosts(src, { viewer: viewerId, post: postId }, true);
}

export type ReplyBranch = {
  post: FeedPost;
  /** The first few responses to this reply, oldest first. */
  children: FeedPost[];
  /** Responses beyond the ones shown. */
  moreCount: number;
};

/**
 * A conversation is a tree, and rendering it as a flat list throws away who was
 * answering whom. This returns direct replies with a glimpse of each sub-thread;
 * following any reply opens it as its own focused thread.
 */
export function getThreadReplies(opts: {
  postId: string;
  viewerId: string;
  limit?: number;
  offset?: number;
  childrenPerBranch?: number;
}): { branches: ReplyBranch[]; hasMore: boolean } {
  const limit = opts.limit ?? 20;
  const offset = opts.offset ?? 0;
  const perBranch = opts.childrenPerBranch ?? 2;

  const src = /* sql */ `
    SELECT id AS post_id, created_at AS sort_key, NULL AS reposter_id
      FROM posts WHERE reply_to_id = @post
     ORDER BY (like_count * 2 + reply_count * 3) DESC, created_at ASC
     LIMIT @limit OFFSET @offset`;
  const direct = selectPosts(
    src,
    { viewer: opts.viewerId, post: opts.postId, ...page(limit, offset) },
    true,
  );
  const hasMore = direct.length > limit;
  const shown = hasMore ? direct.slice(0, limit) : direct;
  if (shown.length === 0) return { branches: [], hasMore };

  // One extra query fetches every sub-reply for the whole page of branches.
  const withChildren = shown.filter((p) => p.reply_count > 0).map((p) => p.id);
  const childrenByParent = new Map<string, FeedPost[]>();

  if (withChildren.length > 0) {
    const childSrc = /* sql */ `
      SELECT id AS post_id, created_at AS sort_key, NULL AS reposter_id
        FROM posts
       WHERE reply_to_id IN (SELECT value FROM json_each(@ids))
       ORDER BY created_at ASC`;
    for (const child of selectPosts(
      childSrc,
      { viewer: opts.viewerId, ids: JSON.stringify(withChildren) },
      true,
    )) {
      const bucket = childrenByParent.get(child.reply_to_id!) ?? [];
      bucket.push(child);
      childrenByParent.set(child.reply_to_id!, bucket);
    }
  }

  const branches = shown.map((post) => {
    const all = childrenByParent.get(post.id) ?? [];
    return {
      post,
      children: all.slice(0, perBranch),
      moreCount: Math.max(0, post.reply_count - Math.min(all.length, perBranch)),
    };
  });

  return { branches, hasMore };
}

export function getReplies(
  postId: string,
  viewerId: string,
  limit = 50,
  offset = 0,
) {
  const src = /* sql */ `
    SELECT id AS post_id, created_at AS sort_key, NULL AS reposter_id
      FROM posts WHERE reply_to_id = @post
     ORDER BY (like_count * 2 + reply_count * 3) DESC, created_at ASC
     LIMIT @limit OFFSET @offset`;
  return paginate(
    selectPosts(src, { viewer: viewerId, post: postId, ...page(limit, offset) }, true),
    limit,
  );
}

// ── Profiles ─────────────────────────────────────────────────────────────────

export function getUserByHandle(handle: string): User | null {
  return (
    (db
      .prepare(`SELECT ${USER_COLUMNS} FROM users WHERE handle = ?`)
      .get(handle.replace(/^@/, "")) as User | undefined) ?? null
  );
}

export function getRelationship(viewerId: string, userId: string) {
  const following = !!db
    .prepare(`SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?`)
    .get(viewerId, userId);
  const followsYou = !!db
    .prepare(`SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?`)
    .get(userId, viewerId);
  return { following, followsYou };
}

export type ProfileTab = "posts" | "replies" | "likes" | "media";

export function getUserPosts(opts: {
  userId: string;
  viewerId: string;
  tab: ProfileTab;
  limit?: number;
  offset?: number;
}) {
  const limit = opts.limit ?? PAGE_SIZE;
  const offset = opts.offset ?? 0;
  const params = { viewer: opts.viewerId, user: opts.userId, ...page(limit, offset) };

  if (opts.tab === "likes") {
    const src = `SELECT post_id, created_at AS sort_key, NULL AS reposter_id
                   FROM likes WHERE user_id = @user
                  ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;
    return paginate(selectPosts(src, params), limit);
  }
  if (opts.tab === "replies") {
    const src = `SELECT id AS post_id, created_at AS sort_key, NULL AS reposter_id
                   FROM posts WHERE author_id = @user AND reply_to_id IS NOT NULL
                  ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;
    return paginate(selectPosts(src, params), limit);
  }
  // Default tab mixes authored posts with reposts, the way a timeline reads.
  const src = /* sql */ `
    SELECT id AS post_id, created_at AS sort_key, NULL AS reposter_id
      FROM posts WHERE author_id = @user AND reply_to_id IS NULL
    UNION ALL
    SELECT post_id, created_at, @user FROM reposts WHERE user_id = @user
    ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;
  return paginate(selectPosts(src, params), limit);
}

export function getBookmarks(viewerId: string, limit = PAGE_SIZE, offset = 0) {
  const src = `SELECT post_id, created_at AS sort_key, NULL AS reposter_id
                 FROM bookmarks WHERE user_id = @viewer
                ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;
  return paginate(selectPosts(src, { viewer: viewerId, ...page(limit, offset) }), limit);
}

export function getTagPosts(tag: string, viewerId: string, limit = PAGE_SIZE, offset = 0) {
  const src = `SELECT post_id, created_at AS sort_key, NULL AS reposter_id
                 FROM post_tags WHERE tag = @tag
                ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;
  return paginate(
    selectPosts(src, { viewer: viewerId, tag: tag.toLowerCase(), ...page(limit, offset) }),
    limit,
  );
}

// ── People ───────────────────────────────────────────────────────────────────

const USER_CARD = /* sql */ `
  SELECT u.id, u.handle, u.name, u.bio, u.location, u.website, u.pronouns,
         u.verified, u.post_count, u.follower_count, u.following_count, u.created_at,
         EXISTS(SELECT 1 FROM follows f WHERE f.follower_id = @viewer AND f.following_id = u.id) AS is_following,
         EXISTS(SELECT 1 FROM follows f WHERE f.follower_id = u.id AND f.following_id = @viewer) AS follows_you,
         (u.id = @viewer) AS is_self
    FROM users u`;

/**
 * People to follow: accounts followed by the people you follow, then anyone
 * else with traction. Never suggests yourself or someone you already follow.
 */
export function getSuggestions(viewerId: string, limit = 3): UserCard[] {
  return db
    .prepare(
      `${USER_CARD}
        WHERE u.id <> @viewer
          AND u.id NOT IN (SELECT following_id FROM follows WHERE follower_id = @viewer)
        ORDER BY (SELECT COUNT(*) FROM follows f2
                   WHERE f2.following_id = u.id
                     AND f2.follower_id IN (SELECT following_id FROM follows WHERE follower_id = @viewer)
                 ) DESC,
                 u.follower_count DESC
        LIMIT @limit`,
    )
    .all({ viewer: viewerId, limit }) as UserCard[];
}

/** Everyone who liked or reposted a post, most recent first. */
export function getPostReactors(opts: {
  postId: string;
  viewerId: string;
  kind: "likes" | "reposts";
  limit?: number;
}): UserCard[] {
  const table = opts.kind === "likes" ? "likes" : "reposts";
  return db
    .prepare(
      `${USER_CARD}
        JOIN ${table} r ON r.user_id = u.id AND r.post_id = @post
        ORDER BY r.created_at DESC LIMIT @limit`,
    )
    .all({ viewer: opts.viewerId, post: opts.postId, limit: opts.limit ?? 60 }) as UserCard[];
}

/** A handful of faces for the post-detail facepile. */
export function getReactorFaces(postId: string, limit = 5) {
  return db
    .prepare(
      `SELECT u.handle, u.name FROM likes l JOIN users u ON u.id = l.user_id
        WHERE l.post_id = ? ORDER BY l.created_at DESC LIMIT ?`,
    )
    .all(postId, limit) as { handle: string; name: string }[];
}

export function getFollowList(opts: {
  userId: string;
  viewerId: string;
  kind: "followers" | "following";
  limit?: number;
}): UserCard[] {
  const join =
    opts.kind === "followers"
      ? `JOIN follows f ON f.follower_id = u.id AND f.following_id = @user`
      : `JOIN follows f ON f.following_id = u.id AND f.follower_id = @user`;
  return db
    .prepare(`${USER_CARD} ${join} ORDER BY f.created_at DESC LIMIT @limit`)
    .all({ viewer: opts.viewerId, user: opts.userId, limit: opts.limit ?? 50 }) as UserCard[];
}

// ── Discovery ────────────────────────────────────────────────────────────────

export function getTrends(limit = 6): Trend[] {
  const since = Date.now() - 1000 * 60 * 60 * 24 * 7;
  return db
    .prepare(
      `SELECT t.tag,
              COUNT(*) AS posts,
              COUNT(DISTINCT p.author_id) AS authors
         FROM post_tags t JOIN posts p ON p.id = t.post_id
        WHERE t.created_at > @since
        GROUP BY t.tag
        ORDER BY authors DESC, posts DESC
        LIMIT @limit`,
    )
    .all({ since, limit }) as Trend[];
}

export function searchPosts(q: string, viewerId: string, limit = PAGE_SIZE, offset = 0) {
  const src = `SELECT id AS post_id, created_at AS sort_key, NULL AS reposter_id
                 FROM posts WHERE body LIKE @q ESCAPE '\\'
                ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;
  return paginate(
    selectPosts(src, { viewer: viewerId, q: `%${escapeLike(q)}%`, ...page(limit, offset) }),
    limit,
  );
}

export function searchUsers(q: string, viewerId: string, limit = 20): UserCard[] {
  const like = `%${escapeLike(q)}%`;
  return db
    .prepare(
      `${USER_CARD}
        WHERE u.handle LIKE @q ESCAPE '\\' OR u.name LIKE @q ESCAPE '\\' OR u.bio LIKE @q ESCAPE '\\'
        ORDER BY (u.handle LIKE @exact) DESC, u.follower_count DESC
        LIMIT @limit`,
    )
    .all({ viewer: viewerId, q: like, exact: `${escapeLike(q)}%`, limit }) as UserCard[];
}

/**
 * People to offer while typing `@`. Accounts the viewer follows come first —
 * you almost always mean someone you already know — then prefix matches, then
 * reach. An empty query is valid: typing `@` alone should suggest immediately.
 */
export function suggestMentions(viewerId: string, q: string, limit = 6): UserCard[] {
  const bare = q.replace(/^@/, "");
  const like = `${escapeLike(bare)}%`;
  const contains = `%${escapeLike(bare)}%`;
  return db
    .prepare(
      `${USER_CARD}
        WHERE (@bare = '' OR u.handle LIKE @contains ESCAPE '\\'
                          OR u.name LIKE @contains ESCAPE '\\')
        ORDER BY EXISTS(SELECT 1 FROM follows f
                         WHERE f.follower_id = @viewer AND f.following_id = u.id) DESC,
                 (u.handle LIKE @like ESCAPE '\\') DESC,
                 (u.name LIKE @like ESCAPE '\\') DESC,
                 u.follower_count DESC
        LIMIT @limit`,
    )
    .all({ viewer: viewerId, bare, like, contains, limit }) as UserCard[];
}

/** Topics to offer while typing `#`, most-used first. */
export function suggestTopics(q: string, limit = 6): Trend[] {
  const bare = q.replace(/^#/, "");
  return db
    .prepare(
      `SELECT t.tag, COUNT(*) AS posts, COUNT(DISTINCT p.author_id) AS authors
         FROM post_tags t JOIN posts p ON p.id = t.post_id
        WHERE (@bare = '' OR t.tag LIKE @contains ESCAPE '\\')
        GROUP BY t.tag
        ORDER BY (t.tag LIKE @like ESCAPE '\\') DESC, posts DESC
        LIMIT @limit`,
    )
    .all({
      bare,
      like: `${escapeLike(bare)}%`,
      contains: `%${escapeLike(bare)}%`,
      limit,
    }) as Trend[];
}

export function searchTags(q: string, limit = 8): Trend[] {
  return db
    .prepare(
      `SELECT tag, COUNT(*) AS posts, COUNT(DISTINCT p.author_id) AS authors
         FROM post_tags t JOIN posts p ON p.id = t.post_id
        WHERE tag LIKE @q ESCAPE '\\'
        GROUP BY tag ORDER BY posts DESC LIMIT @limit`,
    )
    .all({ q: `%${escapeLike(q)}%`, limit }) as Trend[];
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

// ── Notifications ────────────────────────────────────────────────────────────

/** Likes, reposts and follows collapse into one row; conversations don't. */
const GROUPED: ReadonlySet<string> = new Set(["like", "repost", "follow"]);

export function getNotifications(viewerId: string, limit = 60): Notification[] {
  const rows = db
    .prepare(
      `SELECT n.id, n.type, n.created_at, n.read_at,
              u.id AS actor_id, u.handle AS actor_handle, u.name AS actor_name,
              u.verified AS actor_verified,
              p.id AS post_id, p.body AS post_body, pa.handle AS post_author_handle
         FROM notifications n
         JOIN users u ON u.id = n.actor_id
         LEFT JOIN posts p ON p.id = n.post_id
         LEFT JOIN users pa ON pa.id = p.author_id
        WHERE n.user_id = @viewer
        ORDER BY n.created_at DESC LIMIT @scan`,
    )
    .all({ viewer: viewerId, scan: limit * 12 }) as Row[];

  const groups = new Map<string, Notification>();

  for (const r of rows) {
    const type = r.type as NotificationType;
    const key = GROUPED.has(type)
      ? `${type}:${(r.post_id as string) ?? ""}`
      : `single:${r.id as string}`;

    const actor = {
      id: r.actor_id as string,
      handle: r.actor_handle as string,
      name: r.actor_name as string,
      verified: r.actor_verified as number,
    };

    const existing = groups.get(key);
    if (existing) {
      existing.count += 1;
      if (existing.actors.length < 3) existing.actors.push(actor);
      existing.unread ||= r.read_at === null;
      continue;
    }

    groups.set(key, {
      id: r.id as string,
      type,
      created_at: r.created_at as number,
      unread: r.read_at === null,
      actors: [actor],
      count: 1,
      post: r.post_id
        ? {
            id: r.post_id as string,
            body: r.post_body as string,
            author_handle: r.post_author_handle as string,
          }
        : null,
    });
  }

  return [...groups.values()].slice(0, limit);
}

export function getUnreadCount(viewerId: string): number {
  const row = db
    .prepare(`SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL`)
    .get(viewerId) as { n: number };
  return row.n;
}

// ── Stats for the landing page ───────────────────────────────────────────────

export function getPublicStats() {
  const row = db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM users) AS people,
              (SELECT COUNT(*) FROM posts) AS posts,
              (SELECT COUNT(DISTINCT tag) FROM post_tags) AS topics`,
    )
    .get() as { people: number; posts: number; topics: number };
  return row;
}
