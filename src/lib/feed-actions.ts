"use server";

import { currentUser } from "./auth";
import {
  countPostsSince,
  getBookmarks,
  getThreadReplies,
  type ReplyBranch,
  type ReplySort,
  getFeed,
  getReplies,
  getTagPosts,
  getUserPosts,
  searchPosts,
  type FeedMode,
  type PostSort,
  type ProfileTab,
} from "./queries";
import type { FeedPost } from "./types";

/**
 * A feed's identity encoded as a string, so any list in the product can page
 * itself through one action instead of one action per surface.
 *
 *   feed:for-you · feed:following · feed:topics · feed:latest
 *   bookmarks · bookmarks:<query> · tag:<sort>:<tag> · search:<sort>:<query>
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
      return me
        ? getBookmarks(viewerId, 20, offset, arg)
        : { posts: [], hasMore: false };
    case "tag": {
      const [sort, ...tagParts] = rest;
      return getTagPosts(
        tagParts.join(":"),
        viewerId,
        20,
        offset,
        sort === "top" ? "top" : "latest",
      );
    }
    case "search": {
      const [sort, ...queryParts] = rest;
      return searchPosts(
        queryParts.join(":"),
        viewerId,
        20,
        offset,
        (sort as PostSort) === "top" ? "top" : "latest",
      );
    }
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

/** Pages the branch list on a thread page. */
export async function loadMoreBranchesAction(
  postId: string,
  offset: number,
  sort: ReplySort = "relevant",
): Promise<{ branches: ReplyBranch[]; hasMore: boolean }> {
  const me = await currentUser();
  return getThreadReplies({ postId, viewerId: me?.id ?? "", offset, sort });
}

/**
 * How many posts have appeared in this feed since the viewer loaded it,
 * excluding their own — those are already on screen via the post stream.
 * Powers the "new posts" pill rather than silently going stale.
 */
export async function countNewPostsAction(
  source: FeedSource,
  since: number,
): Promise<number> {
  const me = await currentUser();
  const viewerId = me?.id ?? "";
  const [kind, ...rest] = source.split(":");
  if (kind !== "feed") return 0;
  const mode = (rest.join(":") || "for-you") as FeedMode;
  return countPostsSince({ viewerId, mode, since });
}
