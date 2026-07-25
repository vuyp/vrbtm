"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import type { FeedPost } from "@/lib/types";

type Listener = (post: FeedPost) => void;

type Stream = {
  /** Announce a post the viewer just created. */
  publish: (post: FeedPost) => void;
  subscribe: (fn: Listener) => () => void;
};

const StreamContext = createContext<Stream | null>(null);

export const usePostStream = () => useContext(StreamContext);

/**
 * Carries a just-created post from whichever composer made it to whichever
 * feed should show it — without a refetch, and without the composer needing to
 * know a feed exists. Deliberately a separate module from ComposerProvider so
 * the composer and the feed don't have to import each other.
 */
export function PostStreamProvider({ children }: { children: ReactNode }) {
  const listeners = useRef<Set<Listener>>(new Set());

  const publish = useCallback((post: FeedPost) => {
    for (const fn of listeners.current) fn(post);
  }, []);

  const subscribe = useCallback((fn: Listener) => {
    listeners.current.add(fn);
    return () => {
      listeners.current.delete(fn);
    };
  }, []);

  const value = useMemo(() => ({ publish, subscribe }), [publish, subscribe]);

  return <StreamContext.Provider value={value}>{children}</StreamContext.Provider>;
}

/** Should a feed showing `source` display this newly created post? */
export function belongsInFeed(
  source: string,
  post: FeedPost,
  viewerHandle: string | null,
): boolean {
  const [kind, ...rest] = source.split(":");
  const arg = rest.join(":");

  switch (kind) {
    case "feed":
      // Timelines show top-level posts; replies live in their thread.
      return post.reply_to_id === null;
    case "replies":
      return post.reply_to_id === arg;
    case "user":
      return (
        post.author.handle === viewerHandle &&
        (rest[1] === "replies" ? post.reply_to_id !== null : post.reply_to_id === null)
      );
    case "tag":
      return post.body.toLowerCase().includes(`#${arg.toLowerCase()}`);
    default:
      return false;
  }
}
