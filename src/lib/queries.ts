import "server-only";

import { db, hasFullText } from "./db";
import type {
  FeedPost,
  Notification,
  NotificationType,
  Poll,
  PollOption,
  PostEdit,
  Trend,
  User,
  UserCard,
} from "./types";

export const PAGE_SIZE = 20;

const USER_COLUMNS = `id, handle, name, bio, location, website, pronouns,
  verified, post_count, follower_count, following_count, pinned_post_id,
  onboarded_at, created_at`;

/**
 * Accounts whose posts must not appear in the viewer's timelines.
 *
 * Muting is one-directional and silent. Blocking is symmetric: a block hides
 * the blocker from the blocked as well, so the fragment tests both columns.
 * With an empty `@viewer` (a signed-out reader) every subquery is empty and
 * the whole clause costs nothing.
 */
const HIDDEN_AUTHORS = /* sql */ `
  SELECT muted_id AS id FROM mutes  WHERE user_id = @viewer
  UNION SELECT blocked_id FROM blocks WHERE user_id = @viewer
  UNION SELECT user_id    FROM blocks WHERE blocked_id = @viewer`;

/** Blocks alone — threads still show muted people, just never surface them. */
const BLOCKED_AUTHORS = /* sql */ `
  SELECT blocked_id AS id FROM blocks WHERE user_id = @viewer
  UNION SELECT user_id FROM blocks WHERE blocked_id = @viewer`;

const notHidden = (column = "author_id") =>
  `AND ${column} NOT IN (${HIDDEN_AUTHORS})`;
const notBlocked = (column = "author_id") =>
  `AND ${column} NOT IN (${BLOCKED_AUTHORS})`;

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
  p.like_count, p.repost_count, p.reply_count, p.quote_count,
  p.reply_policy, p.edited_at, p.thread_index, p.created_at,
  a.handle AS a_handle, a.name AS a_name, a.bio AS a_bio, a.location AS a_location,
  a.website AS a_website, a.pronouns AS a_pronouns, a.verified AS a_verified,
  a.post_count AS a_post_count, a.follower_count AS a_follower_count,
  a.following_count AS a_following_count, a.pinned_post_id AS a_pinned,
  a.created_at AS a_created_at,
  q.id AS q_id, q.body AS q_body, q.created_at AS q_created_at,
  qa.id AS qa_id, qa.handle AS qa_handle, qa.name AS qa_name, qa.verified AS qa_verified,
  rpa.handle AS reply_to_handle,
  rb.handle AS rb_handle, rb.name AS rb_name,
  EXISTS(SELECT 1 FROM polls pl WHERE pl.post_id = p.id) AS has_poll,
  EXISTS(SELECT 1 FROM likes     x WHERE x.post_id = p.id AND x.user_id = @viewer) AS liked,
  EXISTS(SELECT 1 FROM reposts   x WHERE x.post_id = p.id AND x.user_id = @viewer) AS reposted,
  EXISTS(SELECT 1 FROM bookmarks x WHERE x.post_id = p.id AND x.user_id = @viewer) AS bookmarked,
  EXISTS(SELECT 1 FROM follows   f WHERE f.follower_id = @viewer
                                    AND f.following_id = p.author_id) AS following_author,
  CASE
    WHEN p.reply_policy = 'everyone' THEN 1
    WHEN p.author_id = @viewer THEN 1
    WHEN @viewer = '' THEN 0
    WHEN p.reply_policy = 'followed' THEN
      EXISTS(SELECT 1 FROM follows f WHERE f.follower_id = p.author_id
                                       AND f.following_id = @viewer)
    ELSE
      instr(lower(p.body),
            '@' || (SELECT lower(handle) FROM users WHERE id = @viewer)) > 0
  END AS can_reply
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
    reply_policy: (row.reply_policy as FeedPost["reply_policy"]) ?? "everyone",
    edited_at: (row.edited_at as number | null) ?? null,
    thread_index: (row.thread_index as number | null) ?? null,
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
      pinned_post_id: (row.a_pinned as string | null) ?? null,
      onboarded_at: null,
      created_at: row.a_created_at as number,
    },
    liked: !!row.liked,
    reposted: !!row.reposted,
    bookmarked: !!row.bookmarked,
    following_author: !!row.following_author,
    can_reply: !!row.can_reply,
    poll: null,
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

/**
 * Attach polls to whichever posts in a page actually have one.
 *
 * Two queries for the whole page rather than two per post: the hydration
 * projection already reports `has_poll`, so a page with no polls costs nothing
 * and a page full of them still costs the same two round trips.
 */
function attachPolls(posts: FeedPost[], ids: string[], viewerId: string): void {
  if (ids.length === 0) return;
  const json = JSON.stringify(ids);

  const meta = db
    .prepare(
      `SELECT pl.post_id, pl.closes_at, pl.vote_count,
              (SELECT option_id FROM poll_votes v
                WHERE v.post_id = pl.post_id AND v.user_id = @viewer) AS voted
         FROM polls pl WHERE pl.post_id IN (SELECT value FROM json_each(@ids))`,
    )
    .all({ ids: json, viewer: viewerId }) as {
    post_id: string;
    closes_at: number;
    vote_count: number;
    voted: string | null;
  }[];

  const options = db
    .prepare(
      `SELECT id, post_id, label, vote_count FROM poll_options
        WHERE post_id IN (SELECT value FROM json_each(@ids))
        ORDER BY position ASC`,
    )
    .all({ ids: json }) as (PollOption & { post_id: string })[];

  const byPost = new Map<string, PollOption[]>();
  for (const o of options) {
    const bucket = byPost.get(o.post_id) ?? [];
    bucket.push({ id: o.id, label: o.label, vote_count: o.vote_count });
    byPost.set(o.post_id, bucket);
  }

  const polls = new Map<string, Poll>();
  const stamp = Date.now();
  for (const m of meta) {
    polls.set(m.post_id, {
      options: byPost.get(m.post_id) ?? [],
      total: m.vote_count,
      closes_at: m.closes_at,
      closed: m.closes_at <= stamp,
      voted_option_id: m.voted,
    });
  }

  for (const post of posts) {
    const poll = polls.get(post.id);
    if (poll) post.poll = poll;
  }
}

function selectPosts(src: string, params: Params, ascending = false): FeedPost[] {
  const sql = `WITH src AS (${src}) ${HYDRATE}
    ORDER BY s.sort_key ${ascending ? "ASC" : "DESC"}, p.id ${ascending ? "ASC" : "DESC"}`;
  const rows = db.prepare(sql).all(params) as Row[];
  const posts = rows.map(hydrate);
  attachPolls(
    posts,
    rows.filter((r) => r.has_poll).map((r) => r.id as string),
    (params.viewer as string) ?? "",
  );
  return posts;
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

export type FeedMode = "for-you" | "following" | "topics" | "latest";

export const FEED_MODES: FeedMode[] = ["for-you", "following", "topics", "latest"];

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
         -- Muting someone you follow is a real thing to want; honour it here
         -- rather than making Following the one feed a mute can't reach.
         ${notHidden("p.author_id")}
      UNION ALL
      SELECT r.post_id, r.created_at, r.user_id
        FROM reposts r JOIN posts rp ON rp.id = r.post_id
       WHERE r.user_id <> @viewer
         AND r.user_id IN (SELECT following_id FROM follows WHERE follower_id = @viewer)
         AND rp.author_id <> @viewer
         ${notHidden("rp.author_id")}
      ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;
    return paginate(selectPosts(src, { viewer, ...page(limit, offset) }), limit);
  }

  if (opts.mode === "topics") {
    // Everything tagged with a topic the viewer follows, newest first. One post
    // carrying three followed tags should still appear once, hence DISTINCT.
    const src = /* sql */ `
      SELECT DISTINCT p.id AS post_id, p.created_at AS sort_key, NULL AS reposter_id
        FROM posts p
        JOIN post_tags t ON t.post_id = p.id
       WHERE t.tag IN (SELECT tag FROM topic_follows WHERE user_id = @viewer)
         AND p.reply_to_id IS NULL
         ${notHidden("p.author_id")}
       ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;
    return paginate(selectPosts(src, { viewer, ...page(limit, offset) }), limit);
  }

  if (opts.mode === "latest") {
    const src = /* sql */ `
      SELECT id AS post_id, created_at AS sort_key, NULL AS reposter_id
        FROM posts WHERE reply_to_id IS NULL
         ${notHidden()}
       ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;
    return paginate(selectPosts(src, { viewer, ...page(limit, offset) }), limit);
  }

  // For You: engagement with a quadratic time decay, nudged toward accounts the
  // viewer already follows and topics they've said they care about, so the feed
  // feels personal from the first session.
  const src = /* sql */ `
    SELECT id AS post_id, NULL AS reposter_id,
      (like_count * 3.0 + repost_count * 5.0 + reply_count * 4.0 + quote_count * 4.0 + 12.0)
      * (CASE WHEN author_id = @viewer THEN 1.6
              WHEN author_id IN (SELECT following_id FROM follows WHERE follower_id = @viewer)
              THEN 2.2 ELSE 1.0 END)
      * (CASE WHEN EXISTS(SELECT 1 FROM post_tags t
                           WHERE t.post_id = posts.id
                             AND t.tag IN (SELECT tag FROM topic_follows
                                            WHERE user_id = @viewer))
              THEN 1.5 ELSE 1.0 END)
      / (((@now - created_at) / 3600000.0 + 2.0) * ((@now - created_at) / 3600000.0 + 2.0))
      AS sort_key
      FROM posts WHERE reply_to_id IS NULL
       ${notHidden()}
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
      : opts.mode === "topics"
        ? `AND EXISTS(SELECT 1 FROM post_tags t WHERE t.post_id = posts.id
                       AND t.tag IN (SELECT tag FROM topic_follows WHERE user_id = @viewer))`
        : "";
  const row = db
    .prepare(
      `SELECT COUNT(*) AS n FROM posts
        WHERE reply_to_id IS NULL
          AND created_at > @since
          AND author_id <> @viewer
          ${notHidden()}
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

/**
 * The rest of a self-authored thread that starts at this post — the numbered
 * continuation an author wrote in one sitting, not other people's replies.
 */
export function getThreadContinuation(
  postId: string,
  viewerId: string,
): FeedPost[] {
  const src = /* sql */ `
    WITH RECURSIVE chain(id) AS (
      SELECT id FROM posts WHERE id = @post
      UNION ALL
      SELECT p.id FROM posts p JOIN chain ON p.reply_to_id = chain.id
       WHERE p.thread_index IS NOT NULL
         AND p.author_id = (SELECT author_id FROM posts WHERE id = @post)
    )
    SELECT c.id AS post_id, p.created_at AS sort_key, NULL AS reposter_id
      FROM chain c JOIN posts p ON p.id = c.id
     WHERE c.id <> @post AND p.thread_index IS NOT NULL`;
  return selectPosts(src, { viewer: viewerId, post: postId }, true);
}

export type ReplyBranch = {
  post: FeedPost;
  /** The first few responses to this reply, oldest first. */
  children: FeedPost[];
  /** Responses beyond the ones shown. */
  moreCount: number;
};

export type ReplySort = "relevant" | "newest" | "oldest";

const REPLY_ORDER: Record<ReplySort, string> = {
  relevant: `(like_count * 2 + reply_count * 3) DESC, created_at ASC`,
  newest: `created_at DESC`,
  oldest: `created_at ASC`,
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
  sort?: ReplySort;
}): { branches: ReplyBranch[]; hasMore: boolean } {
  const limit = opts.limit ?? 20;
  const offset = opts.offset ?? 0;
  const perBranch = opts.childrenPerBranch ?? 2;
  const order = REPLY_ORDER[opts.sort ?? "relevant"];

  const src = /* sql */ `
    SELECT id AS post_id, created_at AS sort_key, NULL AS reposter_id
      FROM posts WHERE reply_to_id = @post
       AND thread_index IS NULL
       ${notBlocked()}
     ORDER BY ${order}
     LIMIT @limit OFFSET @offset`;
  const direct = selectPosts(
    src,
    { viewer: opts.viewerId, post: opts.postId, ...page(limit, offset) },
    (opts.sort ?? "relevant") !== "newest",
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
         ${notBlocked()}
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
       ${notBlocked()}
     ORDER BY (like_count * 2 + reply_count * 3) DESC, created_at ASC
     LIMIT @limit OFFSET @offset`;
  return paginate(
    selectPosts(src, { viewer: viewerId, post: postId, ...page(limit, offset) }, true),
    limit,
  );
}

/** Every superseded wording of a post, newest first. */
export function getPostEdits(postId: string): PostEdit[] {
  return db
    .prepare(
      `SELECT id, body, created_at FROM post_edits
        WHERE post_id = ? ORDER BY created_at DESC`,
    )
    .all(postId) as PostEdit[];
}

// ── Profiles ─────────────────────────────────────────────────────────────────

export function getUserByHandle(handle: string): User | null {
  return (
    (db
      .prepare(`SELECT ${USER_COLUMNS} FROM users WHERE handle = ?`)
      .get(handle.replace(/^@/, "")) as User | undefined) ?? null
  );
}

export type Relationship = {
  following: boolean;
  followsYou: boolean;
  muted: boolean;
  /** The viewer has blocked them. */
  blocked: boolean;
  /** They have blocked the viewer. */
  blockedBy: boolean;
};

export function getRelationship(viewerId: string, userId: string): Relationship {
  const row = db
    .prepare(
      `SELECT
         EXISTS(SELECT 1 FROM follows WHERE follower_id = @viewer AND following_id = @user) AS following,
         EXISTS(SELECT 1 FROM follows WHERE follower_id = @user AND following_id = @viewer) AS followsYou,
         EXISTS(SELECT 1 FROM mutes   WHERE user_id = @viewer AND muted_id = @user) AS muted,
         EXISTS(SELECT 1 FROM blocks  WHERE user_id = @viewer AND blocked_id = @user) AS blocked,
         EXISTS(SELECT 1 FROM blocks  WHERE user_id = @user AND blocked_id = @viewer) AS blockedBy`,
    )
    .get({ viewer: viewerId, user: userId }) as Record<string, number>;
  return {
    following: !!row.following,
    followsYou: !!row.followsYou,
    muted: !!row.muted,
    blocked: !!row.blocked,
    blockedBy: !!row.blockedBy,
  };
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
    // Continuations of the author's own thread are replies in the data but not
    // in the reading — they belong under their opener, not loose in this list.
    const src = `SELECT id AS post_id, created_at AS sort_key, NULL AS reposter_id
                   FROM posts WHERE author_id = @user AND reply_to_id IS NOT NULL
                     AND thread_index IS NULL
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

/** The post an account has chosen to lead with, if it still exists. */
export function getPinnedPost(userId: string, viewerId: string): FeedPost | null {
  const row = db
    .prepare(`SELECT pinned_post_id FROM users WHERE id = ?`)
    .get(userId) as { pinned_post_id: string | null } | undefined;
  if (!row?.pinned_post_id) return null;
  const post = getPost(row.pinned_post_id, viewerId);
  if (!post || post.author_id !== userId) return null;
  return { ...post, pinned: true };
}

export function getBookmarks(
  viewerId: string,
  limit = PAGE_SIZE,
  offset = 0,
  query = "",
) {
  const q = query.trim();
  const filter = q
    ? `AND (SELECT 1 FROM posts p JOIN users u ON u.id = p.author_id
             WHERE p.id = bookmarks.post_id
               AND (p.body LIKE @q ESCAPE '\\' OR u.handle LIKE @q ESCAPE '\\'
                    OR u.name LIKE @q ESCAPE '\\'))`
    : "";
  const src = `SELECT post_id, created_at AS sort_key, NULL AS reposter_id
                 FROM bookmarks WHERE user_id = @viewer ${filter}
                ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;
  return paginate(
    selectPosts(src, {
      viewer: viewerId,
      q: `%${escapeLike(q)}%`,
      ...page(limit, offset),
    }),
    limit,
  );
}

export function getTagPosts(
  tag: string,
  viewerId: string,
  limit = PAGE_SIZE,
  offset = 0,
  sort: "latest" | "top" = "latest",
) {
  const src =
    sort === "top"
      ? /* sql */ `
        SELECT t.post_id, (p.like_count * 3 + p.repost_count * 5 + p.reply_count * 4)
                 AS sort_key, NULL AS reposter_id
          FROM post_tags t JOIN posts p ON p.id = t.post_id
         WHERE t.tag = @tag ${notHidden("p.author_id")}
         ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`
      : /* sql */ `
        SELECT t.post_id, t.created_at AS sort_key, NULL AS reposter_id
          FROM post_tags t JOIN posts p ON p.id = t.post_id
         WHERE t.tag = @tag ${notHidden("p.author_id")}
         ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;
  return paginate(
    selectPosts(src, { viewer: viewerId, tag: tag.toLowerCase(), ...page(limit, offset) }),
    limit,
  );
}

// ── People ───────────────────────────────────────────────────────────────────

const USER_CARD = /* sql */ `
  SELECT u.id, u.handle, u.name, u.bio, u.location, u.website, u.pronouns,
         u.verified, u.post_count, u.follower_count, u.following_count,
         u.pinned_post_id, u.onboarded_at, u.created_at,
         EXISTS(SELECT 1 FROM follows f WHERE f.follower_id = @viewer AND f.following_id = u.id) AS is_following,
         EXISTS(SELECT 1 FROM follows f WHERE f.follower_id = u.id AND f.following_id = @viewer) AS follows_you,
         EXISTS(SELECT 1 FROM mutes  m WHERE m.user_id = @viewer AND m.muted_id = u.id) AS is_muted,
         EXISTS(SELECT 1 FROM blocks b WHERE b.user_id = @viewer AND b.blocked_id = u.id) AS is_blocked,
         (u.id = @viewer) AS is_self
    FROM users u`;

/**
 * People to follow: accounts followed by the people you follow, then anyone
 * else with traction. Never suggests yourself, someone you already follow, or
 * anyone you've muted or blocked.
 */
export function getSuggestions(viewerId: string, limit = 3): UserCard[] {
  return db
    .prepare(
      `${USER_CARD}
        WHERE u.id <> @viewer
          AND u.id NOT IN (SELECT following_id FROM follows WHERE follower_id = @viewer)
          AND u.id NOT IN (${HIDDEN_AUTHORS})
        ORDER BY (SELECT COUNT(*) FROM follows f2
                   WHERE f2.following_id = u.id
                     AND f2.follower_id IN (SELECT following_id FROM follows WHERE follower_id = @viewer)
                 ) DESC,
                 u.follower_count DESC
        LIMIT @limit`,
    )
    .all({ viewer: viewerId, limit }) as UserCard[];
}

/** Accounts the viewer has muted or blocked, for the moderation settings. */
export function getModerationList(
  viewerId: string,
  kind: "muted" | "blocked",
): UserCard[] {
  const join =
    kind === "muted"
      ? `JOIN mutes m ON m.muted_id = u.id AND m.user_id = @viewer`
      : `JOIN blocks b ON b.blocked_id = u.id AND b.user_id = @viewer`;
  const order = kind === "muted" ? "m.created_at" : "b.created_at";
  return db
    .prepare(`${USER_CARD} ${join} ORDER BY ${order} DESC LIMIT 200`)
    .all({ viewer: viewerId }) as UserCard[];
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

const DAY_MS = 1000 * 60 * 60 * 24;

/**
 * Seven daily counts for a topic, oldest first.
 *
 * Volume alone can't tell you whether a topic is arriving or leaving, and a
 * trending list that can't distinguish the two is just a popularity list.
 */
function sparklines(tags: string[], days = 7): Map<string, number[]> {
  const out = new Map<string, number[]>();
  if (tags.length === 0) return out;
  const start = Date.now() - days * DAY_MS;
  const rows = db
    .prepare(
      `SELECT tag, CAST((created_at - @start) / @day AS INTEGER) AS bucket, COUNT(*) AS n
         FROM post_tags
        WHERE created_at > @start
          AND tag IN (SELECT value FROM json_each(@tags))
        GROUP BY tag, bucket`,
    )
    .all({ start, day: DAY_MS, tags: JSON.stringify(tags) }) as {
    tag: string;
    bucket: number;
    n: number;
  }[];

  for (const tag of tags) out.set(tag.toLowerCase(), new Array(days).fill(0));
  for (const r of rows) {
    const series = out.get(r.tag.toLowerCase());
    if (series && r.bucket >= 0 && r.bucket < days) series[r.bucket] += r.n;
  }
  return out;
}

export function getTrends(limit = 6, viewerId = ""): Trend[] {
  const since = Date.now() - 7 * DAY_MS;
  const rows = db
    .prepare(
      `SELECT t.tag,
              COUNT(*) AS posts,
              COUNT(DISTINCT p.author_id) AS authors,
              EXISTS(SELECT 1 FROM topic_follows tf
                      WHERE tf.user_id = @viewer AND tf.tag = t.tag) AS followed
         FROM post_tags t JOIN posts p ON p.id = t.post_id
        WHERE t.created_at > @since
        GROUP BY t.tag
        ORDER BY authors DESC, posts DESC
        LIMIT @limit`,
    )
    .all({ since, limit, viewer: viewerId }) as {
    tag: string;
    posts: number;
    authors: number;
    followed: number;
  }[];

  const spark = sparklines(rows.map((r) => r.tag));
  return rows.map((r) => ({
    tag: r.tag,
    posts: r.posts,
    authors: r.authors,
    followed: !!r.followed,
    spark: spark.get(r.tag.toLowerCase()) ?? [],
  }));
}

/** Everything known about one topic, for its own page. */
export function getTopic(tag: string, viewerId = ""): Trend {
  const key = tag.toLowerCase();
  const row = db
    .prepare(
      `SELECT COUNT(*) AS posts, COUNT(DISTINCT p.author_id) AS authors
         FROM post_tags t JOIN posts p ON p.id = t.post_id
        WHERE t.tag = ?`,
    )
    .get(key) as { posts: number; authors: number };
  const followed = !!db
    .prepare(`SELECT 1 FROM topic_follows WHERE user_id = ? AND tag = ?`)
    .get(viewerId, key);
  return {
    tag: key,
    posts: row.posts,
    authors: row.authors,
    followed,
    spark: sparklines([key]).get(key) ?? [],
  };
}

/** Topics the viewer follows, most active first. */
export function getFollowedTopics(viewerId: string, limit = 12): Trend[] {
  if (!viewerId) return [];
  return db
    .prepare(
      `SELECT tf.tag,
              (SELECT COUNT(*) FROM post_tags t WHERE t.tag = tf.tag) AS posts,
              (SELECT COUNT(DISTINCT p.author_id) FROM post_tags t
                 JOIN posts p ON p.id = t.post_id WHERE t.tag = tf.tag) AS authors,
              1 AS followed
         FROM topic_follows tf
        WHERE tf.user_id = @viewer
        ORDER BY posts DESC
        LIMIT @limit`,
    )
    .all({ viewer: viewerId, limit }) as Trend[];
}

// ── Search ───────────────────────────────────────────────────────────────────

export type SearchQuery = {
  /** Free text, with every operator stripped out. */
  text: string;
  /** `from:handle` — restrict to one author. */
  from: string | null;
  /** `#tag` used as a filter rather than a word. */
  tag: string | null;
  /** `has:poll`, `has:links`, `has:replies`. */
  has: string | null;
  /** `min:50` — a floor on likes. */
  minLikes: number;
};

const OPERATOR_RE = /\b(from|has|min):([\w.]+)/gi;

/**
 * Parse the operator language out of a search box.
 *
 *   climate from:saraswati has:poll min:20 #ocean
 *
 * Anything that isn't an operator stays as free text, so a person who has
 * never heard of the operators still gets a plain search.
 */
export function parseSearchQuery(raw: string): SearchQuery {
  const query: SearchQuery = {
    text: "",
    from: null,
    tag: null,
    has: null,
    minLikes: 0,
  };

  let rest = raw.replace(OPERATOR_RE, (_match, key: string, value: string) => {
    const k = key.toLowerCase();
    if (k === "from") query.from = value.replace(/^@/, "").toLowerCase();
    else if (k === "has") query.has = value.toLowerCase();
    else if (k === "min") query.minLikes = Number.parseInt(value, 10) || 0;
    return " ";
  });

  // A lone `#topic` is a filter; `#topic` among other words is just a word.
  const tagOnly = rest.trim().match(/^#([\p{L}\p{N}_]{1,40})$/u);
  if (tagOnly) {
    query.tag = tagOnly[1].toLowerCase();
    rest = "";
  }

  query.text = rest.replace(/\s+/g, " ").trim();
  return query;
}

/** Turn free text into an FTS5 MATCH expression, safely quoted. */
function ftsExpression(text: string): string | null {
  const terms = text
    .split(/\s+/)
    .map((t) => t.replace(/["*]/g, "").trim())
    .filter((t) => t.length > 0);
  if (terms.length === 0) return null;
  // Every term is quoted, and the last one gets a prefix wildcard so search
  // responds while the word is still being typed.
  return terms.map((t, i) => (i === terms.length - 1 ? `"${t}"*` : `"${t}"`)).join(" AND ");
}

export type PostSort = "top" | "latest";

export function searchPosts(
  raw: string,
  viewerId: string,
  limit = PAGE_SIZE,
  offset = 0,
  sort: PostSort = "latest",
) {
  const parsed = parseSearchQuery(raw);
  const params: Params = {
    viewer: viewerId,
    ...page(limit, offset),
    from: parsed.from ?? "",
    tag: parsed.tag ?? "",
    minLikes: parsed.minLikes,
    q: `%${escapeLike(parsed.text)}%`,
    match: ftsExpression(parsed.text) ?? "",
  };

  const filters = [
    parsed.from ? `AND a.handle = @from COLLATE NOCASE` : "",
    parsed.tag
      ? `AND EXISTS(SELECT 1 FROM post_tags pt WHERE pt.post_id = p.id AND pt.tag = @tag)`
      : "",
    parsed.minLikes > 0 ? `AND p.like_count >= @minLikes` : "",
    parsed.has === "poll" ? `AND EXISTS(SELECT 1 FROM polls pl WHERE pl.post_id = p.id)` : "",
    parsed.has === "links" ? `AND p.body LIKE '%http%'` : "",
    parsed.has === "replies" ? `AND p.reply_count > 0` : "",
    notHidden("p.author_id"),
  ].join(" ");

  // Rank by relevance when the engine can supply one, otherwise by heat.
  const order =
    sort === "top"
      ? `(p.like_count * 3 + p.repost_count * 5 + p.reply_count * 4)`
      : `p.created_at`;

  const useFts = hasFullText() && params.match !== "";
  const textFilter = useFts
    ? `AND p.id IN (SELECT post_id FROM posts_fts WHERE posts_fts MATCH @match)`
    : parsed.text
      ? `AND p.body LIKE @q ESCAPE '\\'`
      : "";

  const src = /* sql */ `
    SELECT p.id AS post_id, ${order} AS sort_key, NULL AS reposter_id
      FROM posts p JOIN users a ON a.id = p.author_id
     WHERE 1 = 1 ${textFilter} ${filters}
     ORDER BY sort_key DESC LIMIT @limit OFFSET @offset`;

  return paginate(selectPosts(src, params), limit);
}

export function searchUsers(q: string, viewerId: string, limit = 20): UserCard[] {
  const bare = q.trim().replace(/^@/, "");
  const like = `%${escapeLike(bare)}%`;
  return db
    .prepare(
      `${USER_CARD}
        WHERE (u.handle LIKE @q ESCAPE '\\' OR u.name LIKE @q ESCAPE '\\'
               OR u.bio LIKE @q ESCAPE '\\')
          AND u.id NOT IN (${BLOCKED_AUTHORS})
        ORDER BY (u.handle LIKE @exact) DESC, u.verified DESC, u.follower_count DESC
        LIMIT @limit`,
    )
    .all({ viewer: viewerId, q: like, exact: `${escapeLike(bare)}%`, limit }) as UserCard[];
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
          AND u.id NOT IN (${BLOCKED_AUTHORS})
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

export function searchTags(q: string, limit = 8, viewerId = ""): Trend[] {
  return db
    .prepare(
      `SELECT tag, COUNT(*) AS posts, COUNT(DISTINCT p.author_id) AS authors,
              EXISTS(SELECT 1 FROM topic_follows tf
                      WHERE tf.user_id = @viewer AND tf.tag = t.tag) AS followed
         FROM post_tags t JOIN posts p ON p.id = t.post_id
        WHERE tag LIKE @q ESCAPE '\\'
        GROUP BY tag ORDER BY posts DESC LIMIT @limit`,
    )
    .all({ q: `%${escapeLike(q)}%`, limit, viewer: viewerId }) as Trend[];
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

// ── Notifications ────────────────────────────────────────────────────────────

/** Likes, reposts and follows collapse into one row; conversations don't. */
const GROUPED: ReadonlySet<string> = new Set(["like", "repost", "follow"]);

export type NotificationFilter = "all" | "mentions" | "reactions" | "follows";

const FILTER_TYPES: Record<NotificationFilter, NotificationType[] | null> = {
  all: null,
  mentions: ["mention", "reply", "quote"],
  reactions: ["like", "repost"],
  follows: ["follow"],
};

export function getNotifications(
  viewerId: string,
  limit = 60,
  filter: NotificationFilter = "all",
): Notification[] {
  const types = FILTER_TYPES[filter];
  const scope = types
    ? `AND n.type IN (${types.map((t) => `'${t}'`).join(",")})`
    : "";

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
        WHERE n.user_id = @viewer ${scope}
          AND n.actor_id NOT IN (${HIDDEN_AUTHORS})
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

// ── Your own numbers ─────────────────────────────────────────────────────────

export type ViewerStats = {
  /** Likes, reposts, replies and quotes received in the last seven days. */
  engagement: number;
  /** The same figure for the seven days before that, for a change reading. */
  previous: number;
  posts7d: number;
  newFollowers7d: number;
};

/**
 * A quiet summary of how the last week went, shown on your own profile. Reach
 * numbers on a text-first network should be a footnote, not a scoreboard.
 */
export function getViewerStats(userId: string): ViewerStats {
  const week = 7 * DAY_MS;
  const nowMs = Date.now();
  const row = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM likes l JOIN posts p ON p.id = l.post_id
          WHERE p.author_id = @user AND l.created_at > @since) +
        (SELECT COUNT(*) FROM reposts r JOIN posts p ON p.id = r.post_id
          WHERE p.author_id = @user AND r.created_at > @since) +
        (SELECT COUNT(*) FROM posts c JOIN posts p ON p.id = c.reply_to_id
          WHERE p.author_id = @user AND c.created_at > @since) AS engagement,
        (SELECT COUNT(*) FROM likes l JOIN posts p ON p.id = l.post_id
          WHERE p.author_id = @user AND l.created_at BETWEEN @before AND @since) +
        (SELECT COUNT(*) FROM reposts r JOIN posts p ON p.id = r.post_id
          WHERE p.author_id = @user AND r.created_at BETWEEN @before AND @since) +
        (SELECT COUNT(*) FROM posts c JOIN posts p ON p.id = c.reply_to_id
          WHERE p.author_id = @user AND c.created_at BETWEEN @before AND @since) AS previous,
        (SELECT COUNT(*) FROM posts WHERE author_id = @user AND created_at > @since) AS posts7d,
        (SELECT COUNT(*) FROM follows WHERE following_id = @user AND created_at > @since)
          AS newFollowers7d`,
    )
    .get({ user: userId, since: nowMs - week, before: nowMs - 2 * week }) as ViewerStats;
  return row;
}

// ── Stats for the landing page ───────────────────────────────────────────────

export function getPublicStats() {
  const row = db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM users) AS people,
              (SELECT COUNT(*) FROM posts) AS posts,
              (SELECT COUNT(DISTINCT tag) FROM post_tags) AS topics,
              (SELECT COUNT(*) FROM polls) AS polls`,
    )
    .get() as { people: number; posts: number; topics: number; polls: number };
  return row;
}
