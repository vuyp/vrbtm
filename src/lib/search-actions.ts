"use server";

import { currentUser } from "./auth";
import {
  getPostEdits,
  getSuggestions,
  searchTags,
  searchUsers,
  suggestMentions,
  suggestTopics,
} from "./queries";
import type { PostEdit, Trend, UserCard } from "./types";

export type Suggestion = {
  /** What gets inserted, without the leading sigil. */
  value: string;
  label: string;
  detail: string;
  /** Present for people, so the picker can draw a portrait. */
  handle?: string;
};

/**
 * Backs the composer's inline `@` and `#` pickers. An empty query is
 * meaningful — typing the sigil alone should suggest something useful.
 */
export async function composerSuggestionsAction(
  kind: "mention" | "topic",
  query: string,
): Promise<Suggestion[]> {
  const me = await currentUser();
  if (!me) return [];

  if (kind === "mention") {
    return suggestMentions(me.id, query, 6).map((u) => ({
      value: u.handle,
      label: u.name,
      detail: `@${u.handle}`,
      handle: u.handle,
    }));
  }

  return suggestTopics(query, 6).map((t) => ({
    value: t.tag,
    label: `#${t.tag}`,
    detail: `${t.posts} ${t.posts === 1 ? "post" : "posts"}`,
  }));
}

/** Type-ahead for the command palette: people and topics only, kept small. */
export async function quickSearchAction(
  q: string,
): Promise<{ users: UserCard[]; tags: Trend[] }> {
  const query = q.trim();
  if (query.length < 1) return { users: [], tags: [] };
  const me = await currentUser();
  return {
    users: searchUsers(query, me?.id ?? "", 5),
    tags: searchTags(query.replace(/^#/, ""), 4, me?.id ?? ""),
  };
}

/** Profile preview behind the hover card, kept to one round trip. */
export async function userPreviewAction(handle: string): Promise<UserCard | null> {
  const me = await currentUser();
  const rows = searchUsers(handle, me?.id ?? "", 8);
  return rows.find((u) => u.handle.toLowerCase() === handle.toLowerCase()) ?? null;
}

/** Previous wordings of a post, fetched only when someone asks to see them. */
export async function postHistoryAction(postId: string): Promise<PostEdit[]> {
  return getPostEdits(postId);
}

/** More people to follow, for the onboarding picker's "show me others". */
export async function moreSuggestionsAction(limit = 12): Promise<UserCard[]> {
  const me = await currentUser();
  if (!me) return [];
  return getSuggestions(me.id, limit);
}
