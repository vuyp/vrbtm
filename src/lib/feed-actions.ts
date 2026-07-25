"use server";

import { currentUser } from "./auth";
import {
  getBookmarks,
  getFeed,
  getReplies,
  getTagPosts,
  getUserPosts,
  searchPosts,
  type FeedMode,
  type ProfileTab,
} from "./queries";
import type { FeedPost } from "./types";

/**
 * A feed's identity encoded as a string, so any list in the product can page
 * itself through one action instead of one action per surface.
 *
 *   feed:for-you · feed:following · feed:latest
 *   bookmarks · tag:<tag> · search:<query>
 *   user:<id>:posts|replies|likes · replies:<postId>
 */
export type FeedSource = string;

export async function loadMoreAction(
  source: FeedSource,
  offset: number,
): Promise<{ posts: FeedPost[]; hasMore: boolean }> {
  const me = await currentUser();
  const viewerId = me?.id ?? "";
  const [kind, ...rest] = source.split(":");
  const arg = rest.join(":");

  switch (kind) {
    case "feed":
      return getFeed({ viewerId, mode: (arg || "for-you") as FeedMode, offset });
    case "bookmarks":
      return me ? getBookmarks(viewerId, 20, offset) : { posts: [], hasMore: false };
    case "tag":
      return getTagPosts(arg, viewerId, 20, offset);
    case "search":
      return searchPosts(arg, viewerId, 20, offset);
    case "replies":
      return getReplies(arg, viewerId, 50, offset);
    case "user": {
      const [userId, tab] = rest;
      return getUserPosts({
        userId,
        viewerId,
        tab: (tab || "posts") as ProfileTab,
        offset,
      });
    }
    default:
      return { posts: [], hasMore: false };
  }
}
