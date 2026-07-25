"use server";

import { currentUser } from "./auth";
import { searchTags, searchUsers } from "./queries";
import type { Trend, UserCard } from "./types";

/** Type-ahead for the command palette: people and topics only, kept small. */
export async function quickSearchAction(
  q: string,
): Promise<{ users: UserCard[]; tags: Trend[] }> {
  const query = q.trim();
  if (query.length < 1) return { users: [], tags: [] };
  const me = await currentUser();
  return {
    users: searchUsers(query, me?.id ?? "", 5),
    tags: searchTags(query.replace(/^#/, ""), 4),
  };
}
