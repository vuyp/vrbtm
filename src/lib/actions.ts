"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, id, now } from "./db";
import {
  authenticate,
  createSession,
  createUser,
  currentUser,
  destroySession,
  type FieldErrors,
} from "./auth";
import { extractMentions, extractTags, MAX_POST_LENGTH, postLength } from "./text";
import { getPost } from "./queries";
import type { FeedPost, NotificationType } from "./types";

// ── Notification plumbing ────────────────────────────────────────────────────

function notify(
  userId: string,
  actorId: string,
  type: NotificationType,
  postId: string | null,
) {
  if (userId === actorId) return; // never notify yourself
  db.prepare(
    `INSERT INTO notifications (id, user_id, actor_id, type, post_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id("n_"), userId, actorId, type, postId, now());
}

/** Withdraw a notification when its cause is undone (unlike, unrepost, unfollow). */
function withdraw(actorId: string, type: NotificationType, postId: string | null) {
  if (postId) {
    db.prepare(
      `DELETE FROM notifications WHERE actor_id = ? AND type = ? AND post_id = ?`,
    ).run(actorId, type, postId);
  } else {
    db.prepare(
      `DELETE FROM notifications WHERE actor_id = ? AND type = ? AND post_id IS NULL`,
    ).run(actorId, type);
  }
}

function refresh() {
  revalidatePath("/", "layout");
}

// ── Authentication ───────────────────────────────────────────────────────────

export type AuthState = { errors?: FieldErrors };

/** Only ever redirect to a path on this site, never to an attacker's URL. */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/home";
}

export async function signUpAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const result = createUser({
    handle: String(formData.get("handle") ?? ""),
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if ("errors" in result) return { errors: result.errors };

  // A brand-new account with an empty feed is a dead end — follow the three
  // most-followed accounts so the first session has something to read.
  const starters = db
    .prepare(
      `SELECT id FROM users WHERE id <> ? ORDER BY follower_count DESC LIMIT 3`,
    )
    .all(result.user.id) as { id: string }[];
  const stamp = now();
  for (const s of starters) {
    db.prepare(
      `INSERT OR IGNORE INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)`,
    ).run(result.user.id, s.id, stamp);
    notify(s.id, result.user.id, "follow", null);
  }

  await createSession(result.user.id);
  refresh();
  redirect(safeNext(formData.get("next")));
}

export async function logInAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const result = authenticate(
    String(formData.get("identifier") ?? ""),
    String(formData.get("password") ?? ""),
  );
  if ("errors" in result) return { errors: result.errors };
  await createSession(result.user.id);
  refresh();
  redirect(safeNext(formData.get("next")));
}

export async function logOutAction(): Promise<void> {
  await destroySession();
  refresh();
  redirect("/");
}

/** Signs in as an existing demo account — the fastest way to see the product. */
export async function demoLogInAction(handle: string): Promise<void> {
  const user = db.prepare(`SELECT id FROM users WHERE handle = ?`).get(handle) as
    | { id: string }
    | undefined;
  if (!user) return;
  await createSession(user.id);
  refresh();
  redirect("/home");
}

// ── Composing ────────────────────────────────────────────────────────────────

export type ComposeState = {
  error?: string;
  ok?: boolean;
  postId?: string;
  /** The hydrated post, so a feed can show it without waiting for a refetch. */
  post?: FeedPost;
};

export async function createPostAction(
  _prev: ComposeState,
  formData: FormData,
): Promise<ComposeState> {
  const me = await currentUser();
  if (!me) return { error: "You need to be signed in to post." };

  const body = String(formData.get("body") ?? "").trim();
  const replyTo = (formData.get("replyTo") as string) || null;
  const quoteOf = (formData.get("quoteOf") as string) || null;

  if (!body && !quoteOf) return { error: "Say something first." };
  if (postLength(body) > MAX_POST_LENGTH)
    return { error: `That's ${postLength(body) - MAX_POST_LENGTH} characters too long.` };

  const parent = replyTo
    ? (db.prepare(`SELECT id, author_id, root_id FROM posts WHERE id = ?`).get(replyTo) as
        | { id: string; author_id: string; root_id: string | null }
        | undefined)
    : undefined;
  if (replyTo && !parent) return { error: "That post no longer exists." };

  const quoted = quoteOf
    ? (db.prepare(`SELECT id, author_id FROM posts WHERE id = ?`).get(quoteOf) as
        | { id: string; author_id: string }
        | undefined)
    : undefined;
  if (quoteOf && !quoted) return { error: "That post no longer exists." };

  const postId = id("p_");
  const stamp = now();
  const rootId = parent ? (parent.root_id ?? parent.id) : null;

  db.transaction(() => {
    db.prepare(
      `INSERT INTO posts (id, author_id, body, reply_to_id, root_id, quote_of_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).run(postId, me.id, body, parent?.id ?? null, rootId, quoted?.id ?? null, stamp);

    for (const tag of extractTags(body)) {
      db.prepare(
        `INSERT OR IGNORE INTO post_tags (post_id, tag, created_at) VALUES (?, ?, ?)`,
      ).run(postId, tag, stamp);
    }

    if (parent) notify(parent.author_id, me.id, "reply", postId);
    if (quoted) notify(quoted.author_id, me.id, "quote", postId);

    const notified = new Set([parent?.author_id, quoted?.author_id, me.id]);
    for (const handle of extractMentions(body)) {
      const target = db.prepare(`SELECT id FROM users WHERE handle = ?`).get(handle) as
        | { id: string }
        | undefined;
      if (target && !notified.has(target.id)) {
        notify(target.id, me.id, "mention", postId);
        notified.add(target.id);
      }
    }
  })();

  refresh();
  return { ok: true, postId, post: getPost(postId, me.id) ?? undefined };
}

export async function deletePostAction(postId: string): Promise<void> {
  const me = await currentUser();
  if (!me) return;
  db.prepare(`DELETE FROM posts WHERE id = ? AND author_id = ?`).run(postId, me.id);
  refresh();
}

// ── Reactions ────────────────────────────────────────────────────────────────

/** Toggle a like. Returns the resulting state so the client can reconcile. */
export async function toggleLikeAction(postId: string): Promise<{ active: boolean }> {
  const me = await currentUser();
  if (!me) return { active: false };

  const existing = db
    .prepare(`SELECT 1 FROM likes WHERE user_id = ? AND post_id = ?`)
    .get(me.id, postId);

  if (existing) {
    db.prepare(`DELETE FROM likes WHERE user_id = ? AND post_id = ?`).run(me.id, postId);
    withdraw(me.id, "like", postId);
    refresh();
    return { active: false };
  }

  const post = db.prepare(`SELECT author_id FROM posts WHERE id = ?`).get(postId) as
    | { author_id: string }
    | undefined;
  if (!post) return { active: false };

  db.prepare(`INSERT INTO likes (user_id, post_id, created_at) VALUES (?, ?, ?)`).run(
    me.id,
    postId,
    now(),
  );
  notify(post.author_id, me.id, "like", postId);
  refresh();
  return { active: true };
}

export async function toggleRepostAction(postId: string): Promise<{ active: boolean }> {
  const me = await currentUser();
  if (!me) return { active: false };

  const existing = db
    .prepare(`SELECT 1 FROM reposts WHERE user_id = ? AND post_id = ?`)
    .get(me.id, postId);

  if (existing) {
    db.prepare(`DELETE FROM reposts WHERE user_id = ? AND post_id = ?`).run(me.id, postId);
    withdraw(me.id, "repost", postId);
    refresh();
    return { active: false };
  }

  const post = db.prepare(`SELECT author_id FROM posts WHERE id = ?`).get(postId) as
    | { author_id: string }
    | undefined;
  if (!post) return { active: false };

  db.prepare(`INSERT INTO reposts (user_id, post_id, created_at) VALUES (?, ?, ?)`).run(
    me.id,
    postId,
    now(),
  );
  notify(post.author_id, me.id, "repost", postId);
  refresh();
  return { active: true };
}

export async function toggleBookmarkAction(postId: string): Promise<{ active: boolean }> {
  const me = await currentUser();
  if (!me) return { active: false };

  const existing = db
    .prepare(`SELECT 1 FROM bookmarks WHERE user_id = ? AND post_id = ?`)
    .get(me.id, postId);

  if (existing) {
    db.prepare(`DELETE FROM bookmarks WHERE user_id = ? AND post_id = ?`).run(me.id, postId);
    refresh();
    return { active: false };
  }
  db.prepare(`INSERT INTO bookmarks (user_id, post_id, created_at) VALUES (?, ?, ?)`).run(
    me.id,
    postId,
    now(),
  );
  refresh();
  return { active: true };
}

export async function toggleFollowAction(userId: string): Promise<{ active: boolean }> {
  const me = await currentUser();
  if (!me || me.id === userId) return { active: false };

  const existing = db
    .prepare(`SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?`)
    .get(me.id, userId);

  if (existing) {
    db.prepare(`DELETE FROM follows WHERE follower_id = ? AND following_id = ?`).run(
      me.id,
      userId,
    );
    withdraw(me.id, "follow", null);
    refresh();
    return { active: false };
  }
  db.prepare(
    `INSERT INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)`,
  ).run(me.id, userId, now());
  notify(userId, me.id, "follow", null);
  refresh();
  return { active: true };
}

// ── Notifications ────────────────────────────────────────────────────────────

export async function markNotificationsReadAction(): Promise<void> {
  const me = await currentUser();
  if (!me) return;
  db.prepare(
    `UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL`,
  ).run(now(), me.id);
  refresh();
}

// ── Profile ──────────────────────────────────────────────────────────────────

export type ProfileState = { errors?: FieldErrors; ok?: boolean };

export async function updateProfileAction(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const me = await currentUser();
  if (!me) return { errors: { form: "You need to be signed in." } };

  const name = String(formData.get("name") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const pronouns = String(formData.get("pronouns") ?? "").trim();
  let website = String(formData.get("website") ?? "").trim();

  const errors: FieldErrors = {};
  if (!name || name.length > 50) errors.name = "A name is required (50 characters max).";
  if (bio.length > 200) errors.bio = "Keep your bio under 200 characters.";
  if (location.length > 40) errors.location = "That's a very long place name.";
  if (pronouns.length > 24) errors.pronouns = "Keep pronouns short.";
  if (website) {
    if (!/^https?:\/\//i.test(website)) website = `https://${website}`;
    if (!/^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(website))
      errors.website = "That doesn’t look like a URL.";
  }
  if (Object.keys(errors).length) return { errors };

  db.prepare(
    `UPDATE users SET name = ?, bio = ?, location = ?, website = ?, pronouns = ? WHERE id = ?`,
  ).run(name, bio, location, website, pronouns, me.id);

  refresh();
  return { ok: true };
}
