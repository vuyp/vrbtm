"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { PostCard } from "./PostCard";
import { loadMoreAction, type FeedSource } from "@/lib/feed-actions";
import type { FeedPost } from "@/lib/types";
import { EmptyState } from "./EmptyState";

export function Feed({
  initial,
  hasMore: initialHasMore,
  source,
  viewerHandle,
  empty,
  hideReplyContext = false,
  className = "",
}: {
  initial: FeedPost[];
  hasMore: boolean;
  source: FeedSource;
  viewerHandle: string | null;
  empty?: { title: string; body: string; action?: React.ReactNode };
  hideReplyContext?: boolean;
  className?: string;
}) {
  const [posts, setPosts] = useState(initial);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [pending, startTransition] = useTransition();
  const sentinel = useRef<HTMLDivElement>(null);
  const loading = useRef(false);

  // A fresh server render (new tab, new query, revalidation) replaces the list.
  useEffect(() => {
    setPosts(initial);
    setHasMore(initialHasMore);
  }, [initial, initialHasMore]);

  const loadMore = useCallback(() => {
    if (loading.current || !hasMore) return;
    loading.current = true;
    startTransition(async () => {
      const next = await loadMoreAction(source, posts.length);
      setPosts((current) => {
        const seen = new Set(current.map((p) => p.id));
        return [...current, ...next.posts.filter((p) => !seen.has(p.id))];
      });
      setHasMore(next.hasMore);
      loading.current = false;
    });
  }, [hasMore, posts.length, source]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => entries[0]?.isIntersecting && loadMore(),
      { rootMargin: "900px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  if (posts.length === 0) {
    return empty ? (
      <EmptyState title={empty.title} body={empty.body} action={empty.action} />
    ) : null;
  }

  return (
    <div className={className}>
      <ol>
        {posts.map((post, i) => (
          <li
            key={`${post.id}-${post.reposted_by?.handle ?? ""}`}
            className="border-b border-line"
            style={{
              animation: i < 12 ? `fade-up .4s cubic-bezier(.22,1,.36,1) both` : undefined,
              animationDelay: i < 12 ? `${Math.min(i, 11) * 22}ms` : undefined,
            }}
          >
            <PostCard
              post={post}
              viewerHandle={viewerHandle}
              hideReplyContext={hideReplyContext}
            />
          </li>
        ))}
      </ol>

      <div ref={sentinel} className="py-8 text-center">
        {hasMore ? (
          <button
            type="button"
            onClick={loadMore}
            disabled={pending}
            className="rounded-full border border-line px-4 py-2 text-[13.5px] font-medium text-muted transition hover:border-line-strong hover:text-ink disabled:opacity-50"
          >
            {pending ? "Loading…" : "Load more"}
          </button>
        ) : (
          <p className="text-[13px] text-faint">
            <span className="wordmark mr-1.5 text-[15px]">§</span>
            You’re all caught up
          </p>
        )}
      </div>
    </div>
  );
}
