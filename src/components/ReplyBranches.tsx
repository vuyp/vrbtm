"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { PostCard } from "./PostCard";
import { EmptyState } from "./EmptyState";
import { usePostStream } from "./PostStream";
import { loadMoreBranchesAction } from "@/lib/feed-actions";
import type { ReplyBranch, ReplySort } from "@/lib/queries";
import type { FeedPost } from "@/lib/types";

/**
 * Renders a conversation as branches rather than a flat run of replies: each
 * direct reply carries a glimpse of the discussion beneath it, with a rail
 * connecting the two so the nesting reads at a glance.
 */
export function ReplyBranches({
  initial,
  hasMore: initialHasMore,
  postId,
  viewerHandle,
  sort = "relevant",
}: {
  initial: ReplyBranch[];
  hasMore: boolean;
  postId: string;
  viewerHandle: string | null;
  sort?: ReplySort;
}) {
  const [branches, setBranches] = useState(initial);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [pending, startTransition] = useTransition();
  const loading = useRef(false);
  const stream = usePostStream();

  useEffect(() => {
    setBranches(initial);
    setHasMore(initialHasMore);
  }, [initial, initialHasMore]);

  // A reply the viewer just wrote appears at the top of the conversation.
  useEffect(() => {
    if (!stream) return;
    return stream.subscribe((post: FeedPost) => {
      if (post.reply_to_id !== postId) return;
      setBranches((current) =>
        current.some((b) => b.post.id === post.id)
          ? current
          : [{ post, children: [], moreCount: 0 }, ...current],
      );
    });
  }, [stream, postId]);

  const loadMore = useCallback(() => {
    if (loading.current || !hasMore) return;
    loading.current = true;
    startTransition(async () => {
      const next = await loadMoreBranchesAction(postId, branches.length, sort);
      setBranches((current) => {
        const seen = new Set(current.map((b) => b.post.id));
        return [...current, ...next.branches.filter((b) => !seen.has(b.post.id))];
      });
      setHasMore(next.hasMore);
      loading.current = false;
    });
  }, [hasMore, branches.length, postId, sort]);

  if (branches.length === 0) {
    return (
      <EmptyState
        glyph="↳"
        title="No replies yet"
        body="Be the first to respond — thoughtfully, ideally."
      />
    );
  }

  return (
    <div>
      <ol>
        {branches.map(({ post, children, moreCount }) => (
          <li key={post.id} className="border-b border-line">
            <PostCard
              post={post}
              viewerHandle={viewerHandle}
              hideReplyContext
              connector={children.length > 0}
            />

            {children.length > 0 ? (
              <ol className="relative pl-6 sm:pl-8">
                {/* The rail that ties a sub-thread to the reply it answers. */}
                <span
                  aria-hidden
                  className="absolute top-0 bottom-6 left-[2.15rem] w-px bg-line sm:left-[2.65rem]"
                />
                {children.map((child) => (
                  <li key={child.id}>
                    <PostCard post={child} viewerHandle={viewerHandle} hideReplyContext />
                  </li>
                ))}
                {moreCount > 0 ? (
                  <li>
                    <Link
                      href={`/${post.author.handle}/status/${post.id}`}
                      className="block px-4 pb-3 text-caption font-medium text-accent hover:underline sm:px-5"
                    >
                      Show {moreCount} more{" "}
                      {moreCount === 1 ? "reply" : "replies"} in this thread
                    </Link>
                  </li>
                ) : null}
              </ol>
            ) : null}
          </li>
        ))}
      </ol>

      <div className="py-8 text-center">
        {hasMore ? (
          <button
            type="button"
            onClick={loadMore}
            disabled={pending}
            className="rounded-full border border-line px-4 py-2 text-caption font-medium text-muted transition hover:border-line-strong hover:text-ink disabled:opacity-50"
          >
            {pending ? "Loading…" : "Load more replies"}
          </button>
        ) : (
          <p className="text-meta text-faint">End of the conversation</p>
        )}
      </div>
    </div>
  );
}
