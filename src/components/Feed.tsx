"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PostCard } from "./PostCard";
import { PostSkeleton } from "./Skeleton";
import { countNewPostsAction, loadMoreAction, type FeedSource } from "@/lib/feed-actions";
import {
  toggleBookmarkAction,
  toggleLikeAction,
  toggleRepostAction,
} from "@/lib/actions";
import type { FeedPost } from "@/lib/types";
import { EmptyState } from "./EmptyState";
import { belongsInFeed, usePostStream } from "./PostStream";
import { useComposer } from "./ComposerProvider";
import { useToast } from "./Toast";
import { formatCount } from "@/lib/format";
import { ArrowUpIcon } from "./Icons";

const POLL_MS = 45_000;

/** Where the reader had got to in each feed, so a back-navigation lands there. */
const scrollMemory = new Map<string, number>();

export function Feed({
  initial,
  hasMore: initialHasMore,
  source,
  viewerHandle,
  empty,
  hideReplyContext = false,
  /** Timelines poll for new posts; profiles and search results don't. */
  live = false,
  className = "",
}: {
  initial: FeedPost[];
  hasMore: boolean;
  source: FeedSource;
  viewerHandle: string | null;
  empty?: { title: string; body: string; action?: React.ReactNode };
  hideReplyContext?: boolean;
  live?: boolean;
  className?: string;
}) {
  const [posts, setPosts] = useState(initial);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [newCount, setNewCount] = useState(0);
  const [selected, setSelected] = useState(-1);
  const [pending, startTransition] = useTransition();

  const sentinel = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const loading = useRef(false);
  const loadedAt = useRef(Date.now());
  const router = useRouter();
  const stream = usePostStream();
  const composer = useComposer();
  const { toast } = useToast();

  // A fresh server render (new tab, new query, revalidation) replaces the list.
  useEffect(() => {
    setPosts(initial);
    setHasMore(initialHasMore);
    setSelected(-1);
  }, [initial, initialHasMore]);

  /*
   * Reading position.
   *
   * Opening a post and coming back should return you to the row you left, not
   * to the top of a feed you have already read. The browser can't restore it
   * for us because the list is rebuilt client-side and is usually shorter on
   * the way back than it was on the way out.
   */
  useEffect(() => {
    const remembered = scrollMemory.get(source);
    if (remembered && remembered > 200) {
      requestAnimationFrame(() => window.scrollTo({ top: remembered }));
    }
    const remember = () => scrollMemory.set(source, window.scrollY);
    window.addEventListener("scroll", remember, { passive: true });
    return () => {
      remember();
      window.removeEventListener("scroll", remember);
    };
  }, [source]);

  // ── Posts the viewer just wrote appear immediately ───────────────────────
  useEffect(() => {
    if (!stream) return;
    return stream.subscribe((post) => {
      if (!belongsInFeed(source, post, viewerHandle)) return;
      setPosts((current) =>
        current.some((p) => p.id === post.id) ? current : [post, ...current],
      );
      setFresh((current) => new Set(current).add(post.id));
      loadedAt.current = Math.max(loadedAt.current, post.created_at);
    });
  }, [stream, source, viewerHandle]);

  // ── Poll for other people's posts ────────────────────────────────────────
  useEffect(() => {
    if (!live) return;
    let cancelled = false;

    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      const n = await countNewPostsAction(source, loadedAt.current);
      if (!cancelled) setNewCount(n);
    };

    const timer = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [live, source]);

  const showNewPosts = useCallback(() => {
    setNewCount(0);
    loadedAt.current = Date.now();
    window.scrollTo({ top: 0, behavior: "smooth" });
    router.refresh();
  }, [router]);

  // ── Paging ───────────────────────────────────────────────────────────────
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

  /*
   * Keyboard.
   *
   * j/k move, Enter opens — and once a row is selected the same letters that
   * label the buttons act on it, so a whole reading session can happen without
   * the pointer. Every mutation goes through the same server action the button
   * does; nothing here is a second implementation of liking.
   */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)
      ) {
        return;
      }
      // Don't fight a dialog for the keyboard.
      if (document.querySelector('[role="dialog"]')) return;

      const post = selected >= 0 ? posts[selected] : null;

      if (e.key === "j" || e.key === "k") {
        e.preventDefault();
        setSelected((current) => {
          const next =
            e.key === "j"
              ? Math.min(current + 1, posts.length - 1)
              : Math.max(current - 1, 0);
          listRef.current
            ?.querySelector(`[data-index="${next}"]`)
            ?.scrollIntoView({ block: "center", behavior: "smooth" });
          return next;
        });
        return;
      }

      if (!post) return;

      switch (e.key) {
        case "Enter":
          e.preventDefault();
          router.push(`/${post.author.handle}/status/${post.id}`);
          return;
        case "l":
          e.preventDefault();
          if (!viewerHandle) return;
          setPosts((current) =>
            current.map((p) =>
              p.id === post.id
                ? {
                    ...p,
                    liked: !p.liked,
                    like_count: Math.max(0, p.like_count + (p.liked ? -1 : 1)),
                  }
                : p,
            ),
          );
          toggleLikeAction(post.id).then(() => router.refresh());
          return;
        case "r":
          e.preventDefault();
          if (!viewerHandle) return;
          composer.open({ replyTo: { id: post.id, handle: post.author.handle } });
          return;
        case "b":
          e.preventDefault();
          if (!viewerHandle) return;
          toggleBookmarkAction(post.id).then((r) => {
            toast(r.active ? "Saved to your bookmarks." : "Removed from bookmarks.");
            router.refresh();
          });
          return;
        case "s":
          e.preventDefault();
          if (!viewerHandle) return;
          toggleRepostAction(post.id).then((r) => {
            toast(r.active ? "Reposted to your timeline." : "Repost removed.");
            router.refresh();
          });
          return;
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [posts, selected, router, viewerHandle, composer, toast]);

  if (posts.length === 0) {
    return empty ? (
      <EmptyState title={empty.title} body={empty.body} action={empty.action} />
    ) : null;
  }

  return (
    <div className={className}>
      {newCount > 0 ? (
        <div className="pointer-events-none sticky top-[3.6rem] z-20 flex justify-center">
          <button
            type="button"
            onClick={showNewPosts}
            className="animate-drop pointer-events-auto -mt-1 mb-2 inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-caption font-semibold text-on-accent shadow-pop transition hover:brightness-110 active:scale-[.97]"
          >
            <ArrowUpIcon size={14} />
            {formatCount(newCount)} new {newCount === 1 ? "post" : "posts"}
          </button>
        </div>
      ) : null}

      <ol ref={listRef}>
        {posts.map((post, i) => (
          <li
            key={`${post.id}-${post.reposted_by?.handle ?? ""}`}
            data-index={i}
            data-selected={i === selected}
            className="border-b border-line"
            /*
             * `backwards`, not `both`: an element left in a filling animation
             * keeps the stacking context the animated transform created, which
             * trapped hover cards underneath later rows. The end state here is
             * the natural one, so backwards fill is all we need.
             */
            style={
              fresh.has(post.id)
                ? { animation: "settle .5s cubic-bezier(.22,1,.36,1) backwards" }
                : i < 12
                  ? {
                      animation: "fade-up .4s cubic-bezier(.22,1,.36,1) backwards",
                      animationDelay: `${Math.min(i, 11) * 22}ms`,
                    }
                  : undefined
            }
          >
            <PostCard
              post={post}
              viewerHandle={viewerHandle}
              hideReplyContext={hideReplyContext}
            />
          </li>
        ))}
      </ol>

      {/* Paging shows the shape of what's coming rather than a bare spinner. */}
      {pending && hasMore ? (
        <div aria-hidden>
          <PostSkeleton />
          <PostSkeleton />
        </div>
      ) : null}

      <div ref={sentinel} className="py-8 text-center">
        {hasMore ? (
          <button
            type="button"
            onClick={loadMore}
            disabled={pending}
            className="rounded-full border border-line px-4 py-2 text-caption font-medium text-muted transition hover:border-line-strong hover:text-ink disabled:opacity-50"
          >
            {pending ? "Loading…" : "Load more"}
          </button>
        ) : (
          <p className="text-meta text-faint">
            <span className="wordmark mr-1.5 text-body">§</span>
            You’re all caught up
          </p>
        )}
      </div>
    </div>
  );
}
