import type DatabaseType from "better-sqlite3";
import { hashPassword } from "./passwords.ts";
import { extractTags } from "./text.ts";
import { SEED_POSTS, SEED_USERS } from "./seed-data.ts";

/** Shared password for every seeded account. */
export const DEMO_PASSWORD = "verbatim";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Deterministic PRNG so a rebuilt database looks identical every time. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeId(rand: () => number, prefix: string, n: number): string {
  return `${prefix}${n.toString(36).padStart(4, "0")}${Math.floor(rand() * 1e9).toString(36)}`;
}

/**
 * Populate an empty database with a believable, fully-connected community:
 * people, threads, quotes, a follow graph, engagement and notifications.
 */
export function seedDatabase(db: DatabaseType.Database): void {
  const rand = mulberry32(0x5eed1);
  const now = Date.now();
  let counter = 0;
  const nextId = (prefix: string) => makeId(rand, prefix, counter++);

  const insertUser = db.prepare(
    `INSERT INTO users (id, handle, name, email, password_hash, bio, location,
                        website, pronouns, verified, created_at)
     VALUES (@id, @handle, @name, @email, @password_hash, @bio, @location,
             @website, @pronouns, @verified, @created_at)`,
  );
  const insertPost = db.prepare(
    `INSERT INTO posts (id, author_id, body, reply_to_id, root_id, quote_of_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertTag = db.prepare(
    `INSERT OR IGNORE INTO post_tags (post_id, tag, created_at) VALUES (?, ?, ?)`,
  );
  const insertFollow = db.prepare(
    `INSERT OR IGNORE INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)`,
  );
  const insertLike = db.prepare(
    `INSERT OR IGNORE INTO likes (user_id, post_id, created_at) VALUES (?, ?, ?)`,
  );
  const insertRepost = db.prepare(
    `INSERT OR IGNORE INTO reposts (user_id, post_id, created_at) VALUES (?, ?, ?)`,
  );
  const insertBookmark = db.prepare(
    `INSERT OR IGNORE INTO bookmarks (user_id, post_id, created_at) VALUES (?, ?, ?)`,
  );
  const insertNotification = db.prepare(
    `INSERT INTO notifications (id, user_id, actor_id, type, post_id, created_at, read_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  const insertPoll = db.prepare(
    `INSERT INTO polls (post_id, closes_at, created_at) VALUES (?, ?, ?)`,
  );
  const insertPollOption = db.prepare(
    `INSERT INTO poll_options (id, post_id, position, label) VALUES (?, ?, ?, ?)`,
  );
  const insertVote = db.prepare(
    `INSERT OR IGNORE INTO poll_votes (post_id, user_id, option_id, created_at)
     VALUES (?, ?, ?, ?)`,
  );
  const insertEdit = db.prepare(
    `INSERT INTO post_edits (id, post_id, body, created_at) VALUES (?, ?, ?, ?)`,
  );
  const insertTopicFollow = db.prepare(
    `INSERT OR IGNORE INTO topic_follows (user_id, tag, created_at) VALUES (?, ?, ?)`,
  );

  const run = db.transaction(() => {
    // ── People ───────────────────────────────────────────────────────────────
    const passwordHash = hashPassword(DEMO_PASSWORD);
    const userIds = new Map<string, string>();

    SEED_USERS.forEach((u, i) => {
      const userId = nextId("u_");
      userIds.set(u.handle, userId);
      insertUser.run({
        id: userId,
        handle: u.handle,
        name: u.name,
        email: `${u.handle}@verbatim.example`,
        password_hash: passwordHash,
        bio: u.bio,
        location: u.location ?? "",
        website: u.website ?? "",
        pronouns: u.pronouns ?? "",
        verified: u.verified ? 1 : 0,
        created_at: now - (400 - i * 9) * DAY,
      });
    });

    // Seeded accounts have lived here for a while — none of them should be
    // dropped into the new-account onboarding flow on first sign-in.
    db.prepare(`UPDATE users SET onboarded_at = ?`).run(now);

    const handles = SEED_USERS.map((u) => u.handle);
    const idOf = (handle: string) => userIds.get(handle)!;

    // ── The follow graph ─────────────────────────────────────────────────────
    // Verified accounts attract broad follows; everyone else gets a plausible
    // cluster, and mutual follows are common but not universal.
    for (const from of SEED_USERS) {
      for (const to of SEED_USERS) {
        if (from.handle === to.handle) continue;
        const base = to.verified ? 0.72 : 0.38;
        if (rand() < base) {
          insertFollow.run(
            idOf(from.handle),
            idOf(to.handle),
            now - Math.floor(rand() * 300 * DAY) - DAY,
          );
        }
      }
    }

    // ── Posts, threads and quotes ────────────────────────────────────────────
    const total = SEED_POSTS.length;
    const allPosts: { id: string; authorId: string; at: number; heat: number }[] = [];

    const addPost = (
      seed: { by: string; body: string },
      at: number,
      replyTo: { id: string; authorId: string; rootId: string } | null,
      quoteOf: { id: string; authorId: string } | null,
      heat: number,
    ) => {
      const postId = nextId("p_");
      const authorId = idOf(seed.by);
      insertPost.run(
        postId,
        authorId,
        seed.body,
        replyTo?.id ?? null,
        replyTo?.rootId ?? null,
        quoteOf?.id ?? null,
        at,
      );
      for (const tag of extractTags(seed.body)) insertTag.run(postId, tag, at);

      if (replyTo && replyTo.authorId !== authorId) {
        notify(replyTo.authorId, authorId, "reply", postId, at);
      }
      if (quoteOf && quoteOf.authorId !== authorId) {
        notify(quoteOf.authorId, authorId, "quote", postId, at);
      }
      allPosts.push({ id: postId, authorId, at, heat });
      return { id: postId, authorId };
    };

    function notify(
      userId: string,
      actorId: string,
      type: string,
      postId: string | null,
      at: number,
    ) {
      // Anything older than five hours has already been seen.
      const read = now - at > 5 * HOUR ? at + 20 * MINUTE : null;
      insertNotification.run(nextId("n_"), userId, actorId, type, postId, at, read);
    }

    SEED_POSTS.forEach((seed, i) => {
      // Newest first in the source file; ages fan out over eleven days.
      const progress = i / Math.max(total - 1, 1);
      const age = Math.pow(progress, 1.85) * 11 * DAY + 4 * MINUTE + rand() * 40 * MINUTE;
      const at = now - Math.floor(age);
      const heat = seed.heat ?? 0.5;

      const root = addPost(seed, at, null, null, heat);

      if (seed.wasEdited) {
        insertEdit.run(nextId("e_"), root.id, seed.wasEdited, at);
        db.prepare(`UPDATE posts SET edited_at = ? WHERE id = ?`).run(
          at + 6 * MINUTE,
          root.id,
        );
      }

      if (seed.pinned) {
        db.prepare(`UPDATE users SET pinned_post_id = ? WHERE id = ?`).run(
          root.id,
          root.authorId,
        );
      }

      if (seed.poll) {
        insertPoll.run(root.id, at + seed.poll.hours * HOUR, at);
        const optionIds = seed.poll.options.map((label, o) => {
          const optionId = nextId("o_");
          insertPollOption.run(optionId, root.id, o, label);
          return optionId;
        });
        // Votes cluster rather than spreading evenly — a poll where every
        // option lands on 25% looks synthetic, because it is.
        const weights = optionIds.map(() => 0.25 + rand() * rand() * 2.2);
        const totalWeight = weights.reduce((a, b) => a + b, 0);
        for (const handle of handles) {
          if (idOf(handle) === root.authorId) continue;
          if (rand() > 0.55 + heat * 0.35) continue;
          let target = rand() * totalWeight;
          let chosen = 0;
          for (let o = 0; o < weights.length; o++) {
            target -= weights[o];
            if (target <= 0) {
              chosen = o;
              break;
            }
          }
          insertVote.run(
            root.id,
            idOf(handle),
            optionIds[chosen],
            at + Math.floor(rand() * Math.min(now - at, seed.poll.hours * HOUR)),
          );
        }
      }

      (seed.replies ?? []).forEach((reply, r) => {
        // Replies land in order, between the parent and now.
        const gap = age * (0.12 + 0.2 * r + rand() * 0.12);
        const replyAt = Math.min(now - 60_000, at + Math.floor(gap));
        const posted = addPost(
          reply,
          replyAt,
          { id: root.id, authorId: root.authorId, rootId: root.id },
          null,
          heat * 0.45,
        );

        // Responses to a reply, so conversations actually branch.
        (reply.replies ?? []).forEach((child, c) => {
          const childAt = Math.min(
            now - 30_000,
            replyAt + Math.floor((now - replyAt) * (0.15 + 0.25 * c + rand() * 0.1)),
          );
          addPost(
            child,
            childAt,
            { id: posted.id, authorId: posted.authorId, rootId: root.id },
            null,
            heat * 0.28,
          );
        });
      });

      if (seed.quotedBy) {
        const quoteAt = Math.min(now - 90_000, at + Math.floor(age * (0.25 + rand() * 0.4)));
        addPost(seed.quotedBy, quoteAt, null, root, heat * 0.7);
      }
    });

    // ── Engagement ───────────────────────────────────────────────────────────
    for (const post of allPosts) {
      const audience = handles.filter((h) => idOf(h) !== post.authorId);

      const likeCount = Math.round(post.heat * audience.length * (0.45 + rand() * 0.5));
      const shuffled = [...audience].sort(() => rand() - 0.5);

      for (const handle of shuffled.slice(0, likeCount)) {
        const at = post.at + Math.floor(rand() * Math.max(now - post.at, MINUTE));
        insertLike.run(idOf(handle), post.id, at);
        notify(post.authorId, idOf(handle), "like", post.id, at);
      }

      const repostCount = Math.round(likeCount * 0.22 * rand());
      for (const handle of shuffled.slice(0, repostCount)) {
        const at = post.at + Math.floor(rand() * Math.max(now - post.at, MINUTE));
        insertRepost.run(idOf(handle), post.id, at);
        notify(post.authorId, idOf(handle), "repost", post.id, at);
      }

      const bookmarkCount = Math.round(likeCount * 0.3 * rand());
      for (const handle of shuffled.slice(0, bookmarkCount)) {
        insertBookmark.run(idOf(handle), post.id, post.at + Math.floor(rand() * HOUR));
      }
    }

    // ── Topic follows ────────────────────────────────────────────────────────
    // People follow the subjects they actually write about, so a seeded
    // account's home timeline has topical pull as well as social pull.
    const authored = db
      .prepare(
        `SELECT p.author_id, t.tag, COUNT(*) AS n
           FROM post_tags t JOIN posts p ON p.id = t.post_id
          GROUP BY p.author_id, t.tag HAVING n >= 2`,
      )
      .all() as { author_id: string; tag: string; n: number }[];
    for (const row of authored) {
      insertTopicFollow.run(row.author_id, row.tag, now - Math.floor(rand() * 90 * DAY));
    }

    // Plus a scattering of the busiest topics, so nobody's Topics tab is empty.
    const busiest = db
      .prepare(
        `SELECT tag, COUNT(*) AS n FROM post_tags
          GROUP BY tag ORDER BY n DESC LIMIT 8`,
      )
      .all() as { tag: string }[];
    for (const handle of handles) {
      for (const t of busiest) {
        if (rand() < 0.45) {
          insertTopicFollow.run(idOf(handle), t.tag, now - Math.floor(rand() * 60 * DAY));
        }
      }
    }

    // ── Follow notifications ─────────────────────────────────────────────────
    const recentFollows = db
      .prepare(
        `SELECT follower_id, following_id, created_at FROM follows
          ORDER BY created_at DESC LIMIT 120`,
      )
      .all() as { follower_id: string; following_id: string; created_at: number }[];
    for (const f of recentFollows) {
      notify(f.following_id, f.follower_id, "follow", null, f.created_at);
    }
  });

  run();
}

/** True when the database has never been populated. */
export function isEmpty(db: DatabaseType.Database): boolean {
  const row = db.prepare(`SELECT COUNT(*) AS n FROM users`).get() as { n: number };
  return row.n === 0;
}
