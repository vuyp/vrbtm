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
import {
  EDIT_WINDOW_MS,
  MAX_THREAD_PARTS,
  POLL_MAX_OPTIONS,
  POLL_MIN_OPTIONS,
  POLL_OPTION_MAX_LENGTH,
} from "./validation";
import type { FeedPost, NotificationType, ReplyPolicy } from "./types";

// ── Notification plumbing ────────────────────────────────────────────────────

function notify(
  userId: string,
  actorId: string,
  type: NotificationType,
  postId: string | null,
) {
  if (userId === actorId) return; // never notify yourself
  // A block is a request not to hear from someone. Honour it at the source
  // rather than filtering it back out on the way to the screen.
  const blocked = db
    .prepare(
      `SELECT 1 FROM blocks
        WHERE (user_id = @a AND blocked_id = @b) OR (user_id = @b AND blocked_id = @a)`,
    )
    .get({ a: userId, b: actorId });
  if (blocked) return;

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

  await createSession(result.user.id);
  refresh();
  // New accounts land in onboarding, which is where the first follows happen.
  const next = formData.get("next");
  redirect(typeof next === "string" && next.startsWith("/") ? safeNext(next) : "/welcome");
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

// ── Onboarding ───────────────────────────────────────────────────────────────

/** Follow the chosen people and topics, then leave onboarding behind for good. */
export async function completeOnboardingAction(input: {
  handles: string[];
  tags: string[];
}): Promise<void> {
  const me = await currentUser();
  if (!me) return;
  const stamp = now();

  db.transaction(() => {
    for (const handle of input.handles.slice(0, 30)) {
      const target = db.prepare(`SELECT id FROM users WHERE handle = ?`).get(handle) as
        | { id: string }
        | undefined;
      if (!target || target.id === me.id) continue;
      db.prepare(
        `INSERT OR IGNORE INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)`,
      ).run(me.id, target.id, stamp);
      notify(target.id, me.id, "follow", null);
    }
    for (const tag of input.tags.slice(0, 20)) {
      db.prepare(
        `INSERT OR IGNORE INTO topic_follows (user_id, tag, created_at) VALUES (?, ?, ?)`,
      ).run(me.id, tag.toLowerCase().replace(/^#/, ""), stamp);
    }
    db.prepare(`UPDATE users SET onboarded_at = ? WHERE id = ?`).run(stamp, me.id);
  })();

  refresh();
}

export async function skipOnboardingAction(): Promise<void> {
  const me = await currentUser();
  if (!me) return;
  db.prepare(`UPDATE users SET onboarded_at = ? WHERE id = ?`).run(now(), me.id);
  refresh();
}

// ── Composing ────────────────────────────────────────────────────────────────

export type PollDraft = { options: string[]; hours: number };

export type ComposeState = {
  error?: string;
  ok?: boolean;
  postId?: string;
  /** The hydrated post, so a feed can show it without waiting for a refetch. */
  post?: FeedPost;
};

const REPLY_POLICIES: ReplyPolicy[] = ["everyone", "followed", "mentioned"];

/** Validate a poll draft, returning the cleaned options or an error string. */
function validatePoll(poll: PollDraft): { options: string[] } | { error: string } {
  const options = poll.options.map((o) => o.trim()).filter(Boolean);
  if (options.length < POLL_MIN_OPTIONS)
    return { error: `A poll needs at least ${POLL_MIN_OPTIONS} choices.` };
  if (options.length > POLL_MAX_OPTIONS)
    return { error: `A poll can have at most ${POLL_MAX_OPTIONS} choices.` };
  if (options.some((o) => o.length > POLL_OPTION_MAX_LENGTH))
    return { error: `Keep each choice under ${POLL_OPTION_MAX_LENGTH} characters.` };
  if (new Set(options.map((o) => o.toLowerCase())).size !== options.length)
    return { error: "Two choices say the same thing." };
  if (!Number.isFinite(poll.hours) || poll.hours <= 0 || poll.hours > 24 * 14)
    return { error: "Choose how long the poll should run." };
  return { options };
}

/**
 * Can this account reply under the parent's reply policy? Enforced here as well
 * as rendered in the UI — a policy the server doesn't check isn't a policy.
 */
function mayReply(
  parent: { id: string; author_id: string; body: string; reply_policy: string },
  viewer: { id: string; handle: string },
): boolean {
  if (parent.author_id === viewer.id) return true;
  switch (parent.reply_policy) {
    case "followed":
      return !!db
        .prepare(`SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?`)
        .get(parent.author_id, viewer.id);
    case "mentioned":
      return extractMentions(parent.body).includes(viewer.handle.toLowerCase());
    default:
      return true;
  }
}

/** Index tags and fan out mention notifications for a freshly written post. */
function indexPost(
  postId: string,
  authorId: string,
  body: string,
  stamp: number,
  alreadyNotified: (string | undefined)[] = [],
) {
  for (const tag of extractTags(body)) {
    db.prepare(
      `INSERT OR IGNORE INTO post_tags (post_id, tag, created_at) VALUES (?, ?, ?)`,
    ).run(postId, tag, stamp);
  }
  const notified = new Set([...alreadyNotified, authorId]);
  for (const handle of extractMentions(body)) {
    const target = db.prepare(`SELECT id FROM users WHERE handle = ?`).get(handle) as
      | { id: string }
      | undefined;
    if (target && !notified.has(target.id)) {
      notify(target.id, authorId, "mention", postId);
      notified.add(target.id);
    }
  }
}

export async function createPostAction(
  _prev: ComposeState,
  formData: FormData,
): Promise<ComposeState> {
  const me = await currentUser();
  if (!me) return { error: "You need to be signed in to post." };

  const body = String(formData.get("body") ?? "").trim();
  const replyTo = (formData.get("replyTo") as string) || null;
  const quoteOf = (formData.get("quoteOf") as string) || null;
  const rawPolicy = String(formData.get("replyPolicy") ?? "everyone") as ReplyPolicy;
  const replyPolicy = REPLY_POLICIES.includes(rawPolicy) ? rawPolicy : "everyone";

  // Additional parts of a thread, written in one sitting and posted as a chain.
  let parts: string[] = [];
  const rawParts = formData.get("parts");
  if (typeof rawParts === "string" && rawParts) {
    try {
      const decoded = JSON.parse(rawParts);
      if (Array.isArray(decoded)) {
        parts = decoded.map((p) => String(p).trim()).filter(Boolean);
      }
    } catch {
      return { error: "That thread couldn’t be read. Try posting it again." };
    }
  }
  if (parts.length + 1 > MAX_THREAD_PARTS)
    return { error: `A thread can run to ${MAX_THREAD_PARTS} parts.` };

  let poll: PollDraft | null = null;
  const rawPoll = formData.get("poll");
  if (typeof rawPoll === "string" && rawPoll) {
    try {
      poll = JSON.parse(rawPoll) as PollDraft;
    } catch {
      return { error: "That poll couldn’t be read. Try again." };
    }
  }

  if (!body && !quoteOf) return { error: "Say something first." };
  const tooLong = [body, ...parts].find((p) => postLength(p) > MAX_POST_LENGTH);
  if (tooLong !== undefined) {
    return {
      error: `That's ${postLength(tooLong) - MAX_POST_LENGTH} characters too long.`,
    };
  }

  let pollOptions: string[] = [];
  if (poll) {
    const checked = validatePoll(poll);
    if ("error" in checked) return { error: checked.error };
    pollOptions = checked.options;
  }

  const parent = replyTo
    ? (db
        .prepare(`SELECT id, author_id, root_id, body, reply_policy FROM posts WHERE id = ?`)
        .get(replyTo) as
        | {
            id: string;
            author_id: string;
            root_id: string | null;
            body: string;
            reply_policy: string;
          }
        | undefined)
    : undefined;
  if (replyTo && !parent) return { error: "That post no longer exists." };
  if (parent && !mayReply(parent, me))
    return { error: "The author limited who can reply to this post." };
  if (parent) {
    const blocked = db
      .prepare(
        `SELECT 1 FROM blocks
          WHERE (user_id = @a AND blocked_id = @b) OR (user_id = @b AND blocked_id = @a)`,
      )
      .get({ a: parent.author_id, b: me.id });
    if (blocked) return { error: "You can’t reply to this post." };
  }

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
      `INSERT INTO posts (id, author_id, body, reply_to_id, root_id, quote_of_id,
                          reply_policy, thread_index, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      postId,
      me.id,
      body,
      parent?.id ?? null,
      rootId,
      quoted?.id ?? null,
      replyPolicy,
      parts.length > 0 ? 1 : null,
      stamp,
    );

    if (parent) notify(parent.author_id, me.id, "reply", postId);
    if (quoted) notify(quoted.author_id, me.id, "quote", postId);
    indexPost(postId, me.id, body, stamp, [parent?.author_id, quoted?.author_id]);

    if (pollOptions.length > 0 && poll) {
      db.prepare(
        `INSERT INTO polls (post_id, closes_at, created_at) VALUES (?, ?, ?)`,
      ).run(postId, stamp + poll.hours * 3600_000, stamp);
      pollOptions.forEach((label, index) => {
        db.prepare(
          `INSERT INTO poll_options (id, post_id, position, label) VALUES (?, ?, ?, ?)`,
        ).run(id("o_"), postId, index, label);
      });
    }

    // Thread parts chain off one another so the conversation nests correctly,
    // one millisecond apart so their order can never be ambiguous.
    let previousId = postId;
    parts.forEach((part, index) => {
      const partId = id("p_");
      const at = stamp + index + 1;
      db.prepare(
        `INSERT INTO posts (id, author_id, body, reply_to_id, root_id, quote_of_id,
                            reply_policy, thread_index, created_at)
         VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?)`,
      ).run(partId, me.id, part, previousId, rootId ?? postId, replyPolicy, index + 2, at);
      indexPost(partId, me.id, part, at);
      previousId = partId;
    });
  })();

  refresh();
  return { ok: true, postId, post: getPost(postId, me.id) ?? undefined };
}

export type EditState = { error?: string; ok?: boolean };

/**
 * Revise a post within the edit window, keeping the old wording on the record.
 * Tags are re-indexed; mentions added by the edit still notify, mentions
 * removed do not un-notify — the person was, in fact, mentioned.
 */
export async function editPostAction(
  postId: string,
  body: string,
): Promise<EditState> {
  const me = await currentUser();
  if (!me) return { error: "You need to be signed in." };

  const post = db
    .prepare(`SELECT id, author_id, body, created_at FROM posts WHERE id = ?`)
    .get(postId) as
    | { id: string; author_id: string; body: string; created_at: number }
    | undefined;

  if (!post) return { error: "That post no longer exists." };
  if (post.author_id !== me.id) return { error: "That isn’t your post." };

  const next = body.trim();
  if (!next) return { error: "A post can’t be emptied — delete it instead." };
  if (postLength(next) > MAX_POST_LENGTH)
    return { error: `That's ${postLength(next) - MAX_POST_LENGTH} characters too long.` };
  if (next === post.body) return { ok: true };
  if (now() - post.created_at > EDIT_WINDOW_MS)
    return { error: "This post is past its 24-hour edit window." };

  const stamp = now();
  db.transaction(() => {
    db.prepare(
      `INSERT INTO post_edits (id, post_id, body, created_at) VALUES (?, ?, ?, ?)`,
    ).run(id("e_"), postId, post.body, stamp);
    db.prepare(`UPDATE posts SET body = ?, edited_at = ? WHERE id = ?`).run(
      next,
      stamp,
      postId,
    );
    db.prepare(`DELETE FROM post_tags WHERE post_id = ?`).run(postId);
    indexPost(postId, me.id, next, post.created_at);
  })();

  refresh();
  return { ok: true };
}

export async function deletePostAction(postId: string): Promise<void> {
  const me = await currentUser();
  if (!me) return;
  db.prepare(`DELETE FROM posts WHERE id = ? AND author_id = ?`).run(postId, me.id);
  refresh();
}

/** Pin a post to the top of your profile, or unpin whatever is there. */
export async function togglePinAction(postId: string): Promise<{ active: boolean }> {
  const me = await currentUser();
  if (!me) return { active: false };

  const owned = db
    .prepare(`SELECT 1 FROM posts WHERE id = ? AND author_id = ?`)
    .get(postId, me.id);
  if (!owned) return { active: false };

  const current = db
    .prepare(`SELECT pinned_post_id FROM users WHERE id = ?`)
    .get(me.id) as { pinned_post_id: string | null };
  const next = current.pinned_post_id === postId ? null : postId;
  db.prepare(`UPDATE users SET pinned_post_id = ? WHERE id = ?`).run(next, me.id);
  refresh();
  return { active: next !== null };
}

// ── Polls ────────────────────────────────────────────────────────────────────

export type VoteResult = {
  ok: boolean;
  error?: string;
  options?: { id: string; vote_count: number }[];
  total?: number;
  votedOptionId?: string | null;
};

/**
 * Cast a vote. One per person per poll, final — a poll you can change your mind
 * on is a poll you can quietly farm, and the results are public either way.
 */
export async function voteAction(
  postId: string,
  optionId: string,
): Promise<VoteResult> {
  const me = await currentUser();
  if (!me) return { ok: false, error: "Sign in to vote." };

  const poll = db.prepare(`SELECT closes_at FROM polls WHERE post_id = ?`).get(postId) as
    | { closes_at: number }
    | undefined;
  if (!poll) return { ok: false, error: "That poll no longer exists." };
  if (poll.closes_at <= now()) return { ok: false, error: "That poll has closed." };

  const option = db
    .prepare(`SELECT id FROM poll_options WHERE id = ? AND post_id = ?`)
    .get(optionId, postId);
  if (!option) return { ok: false, error: "That choice isn’t on this poll." };

  const existing = db
    .prepare(`SELECT option_id FROM poll_votes WHERE post_id = ? AND user_id = ?`)
    .get(postId, me.id) as { option_id: string } | undefined;

  if (!existing) {
    db.prepare(
      `INSERT INTO poll_votes (post_id, user_id, option_id, created_at) VALUES (?, ?, ?, ?)`,
    ).run(postId, me.id, optionId, now());
  }

  const options = db
    .prepare(`SELECT id, vote_count FROM poll_options WHERE post_id = ? ORDER BY position`)
    .all(postId) as { id: string; vote_count: number }[];
  const total = db.prepare(`SELECT vote_count FROM polls WHERE post_id = ?`).get(postId) as
    | { vote_count: number }
    | undefined;

  refresh();
  return {
    ok: true,
    options,
    total: total?.vote_count ?? 0,
    votedOptionId: existing?.option_id ?? optionId,
  };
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

/** Follow or unfollow a topic — the same gesture as following a person. */
export async function toggleTopicFollowAction(
  tag: string,
): Promise<{ active: boolean }> {
  const me = await currentUser();
  if (!me) return { active: false };
  const key = tag.toLowerCase().replace(/^#/, "");
  if (!key) return { active: false };

  const existing = db
    .prepare(`SELECT 1 FROM topic_follows WHERE user_id = ? AND tag = ?`)
    .get(me.id, key);

  if (existing) {
    db.prepare(`DELETE FROM topic_follows WHERE user_id = ? AND tag = ?`).run(me.id, key);
    refresh();
    return { active: false };
  }
  db.prepare(
    `INSERT OR IGNORE INTO topic_follows (user_id, tag, created_at) VALUES (?, ?, ?)`,
  ).run(me.id, key, now());
  refresh();
  return { active: true };
}

// ── Moderation ───────────────────────────────────────────────────────────────

export async function toggleMuteAction(userId: string): Promise<{ active: boolean }> {
  const me = await currentUser();
  if (!me || me.id === userId) return { active: false };

  const existing = db
    .prepare(`SELECT 1 FROM mutes WHERE user_id = ? AND muted_id = ?`)
    .get(me.id, userId);

  if (existing) {
    db.prepare(`DELETE FROM mutes WHERE user_id = ? AND muted_id = ?`).run(me.id, userId);
    refresh();
    return { active: false };
  }
  db.prepare(`INSERT INTO mutes (user_id, muted_id, created_at) VALUES (?, ?, ?)`).run(
    me.id,
    userId,
    now(),
  );
  refresh();
  return { active: true };
}

/**
 * Blocking is a clean break: the follow graph between the two accounts is
 * severed in both directions and any notification either caused is withdrawn.
 */
export async function toggleBlockAction(userId: string): Promise<{ active: boolean }> {
  const me = await currentUser();
  if (!me || me.id === userId) return { active: false };

  const existing = db
    .prepare(`SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?`)
    .get(me.id, userId);

  if (existing) {
    db.prepare(`DELETE FROM blocks WHERE user_id = ? AND blocked_id = ?`).run(
      me.id,
      userId,
    );
    refresh();
    return { active: false };
  }

  db.transaction(() => {
    db.prepare(`INSERT INTO blocks (user_id, blocked_id, created_at) VALUES (?, ?, ?)`).run(
      me.id,
      userId,
      now(),
    );
    db.prepare(
      `DELETE FROM follows WHERE (follower_id = @a AND following_id = @b)
                              OR (follower_id = @b AND following_id = @a)`,
    ).run({ a: me.id, b: userId });
    db.prepare(
      `DELETE FROM notifications WHERE (user_id = @a AND actor_id = @b)
                                    OR (user_id = @b AND actor_id = @a)`,
    ).run({ a: me.id, b: userId });
  })();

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

export async function clearNotificationsAction(): Promise<void> {
  const me = await currentUser();
  if (!me) return;
  db.prepare(`DELETE FROM notifications WHERE user_id = ?`).run(me.id);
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

/** Deleting an account removes its rows; cascades take care of the rest. */
export async function deleteAccountAction(confirmation: string): Promise<{ error?: string }> {
  const me = await currentUser();
  if (!me) return { error: "You need to be signed in." };
  if (confirmation.trim().toLowerCase() !== me.handle.toLowerCase())
    return { error: "Type your handle exactly to confirm." };

  db.prepare(`DELETE FROM users WHERE id = ?`).run(me.id);
  await destroySession();
  refresh();
  redirect("/");
}
