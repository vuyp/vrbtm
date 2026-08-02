"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  toggleBookmarkAction,
  toggleLikeAction,
  toggleRepostAction,
} from "@/lib/actions";
import { formatCount } from "@/lib/format";
import type { FeedPost } from "@/lib/types";
import { useComposer } from "./ComposerProvider";
import { useToast } from "./Toast";
import { Menu, MenuItem } from "./Menu";
import {
  BookmarkIcon,
  HeartIcon,
  QuoteIcon,
  ReplyIcon,
  RepostIcon,
  ShareIcon,
} from "./Icons";

type Tone = "accent" | "mint" | "rose" | "sky";

const TONES: Record<Tone, { text: string; bg: string }> = {
  accent: { text: "group-hover:text-accent", bg: "group-hover:bg-accent-soft" },
  mint: { text: "group-hover:text-mint", bg: "group-hover:bg-mint-soft" },
  rose: { text: "group-hover:text-rose", bg: "group-hover:bg-rose-soft" },
  sky: { text: "group-hover:text-sky", bg: "group-hover:bg-sky-soft" },
};

const ACTIVE: Record<Tone, string> = {
  accent: "text-accent",
  mint: "text-mint",
  rose: "text-rose",
  sky: "text-sky",
};

function ActionButton({
  icon,
  count,
  label,
  tone,
  active = false,
  pulse = false,
  disabled = false,
  onClick,
}: {
  icon: React.ReactNode;
  count?: number;
  label: string;
  tone: Tone;
  active?: boolean;
  pulse?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        onClick();
      }}
      className={`group -ml-1.5 flex items-center gap-0.5 rounded-full text-muted transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        active ? ACTIVE[tone] : ""
      } ${disabled ? "" : TONES[tone].text}`}
    >
      <span
        className={`relative grid size-8 place-items-center rounded-full transition-colors ${
          disabled ? "" : TONES[tone].bg
        }`}
      >
        <span className={pulse ? "animate-pop block" : "block"}>{icon}</span>
        {/* A like leaves a ring behind it — one frame of feedback, then gone. */}
        {pulse ? (
          <span
            aria-hidden
            className="absolute inset-0 rounded-full border-2 border-rose"
            style={{ animation: "ring-out .5s ease-out forwards" }}
          />
        ) : null}
      </span>
      {count !== undefined ? (
        <span
          data-action-count
          className={`tabular min-w-[1ch] text-meta transition-colors ${
            count === 0 ? "opacity-0" : "opacity-100"
          }`}
        >
          {formatCount(count)}
        </span>
      ) : null}
    </button>
  );
}

export function PostActions({
  post,
  signedIn,
  className = "",
}: {
  post: FeedPost;
  signedIn: boolean;
  className?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const composer = useComposer();
  const [, startTransition] = useTransition();

  const [liked, setLiked] = useState(post.liked);
  const [likes, setLikes] = useState(post.like_count);
  const [reposted, setReposted] = useState(post.reposted);
  const [reposts, setReposts] = useState(post.repost_count);
  const [saved, setSaved] = useState(post.bookmarked);
  const [pulse, setPulse] = useState(false);

  // Re-sync whenever the server sends a fresher copy of this post.
  useEffect(() => {
    setLiked(post.liked);
    setLikes(post.like_count);
  }, [post.liked, post.like_count]);
  useEffect(() => {
    setReposted(post.reposted);
    setReposts(post.repost_count);
  }, [post.reposted, post.repost_count]);
  useEffect(() => setSaved(post.bookmarked), [post.bookmarked]);

  function guard(): boolean {
    if (signedIn) return true;
    toast("Sign in to join the conversation.", {
      tone: "error",
      action: { label: "Sign in", href: "/login" },
    });
    return false;
  }

  function like() {
    if (!guard()) return;
    const next = !liked;
    setLiked(next);
    setLikes((n) => Math.max(0, n + (next ? 1 : -1)));
    if (next) {
      setPulse(true);
      setTimeout(() => setPulse(false), 500);
    }
    startTransition(async () => {
      const r = await toggleLikeAction(post.id);
      setLiked(r.active);
      router.refresh();
    });
  }

  function repost() {
    if (!guard()) return;
    const next = !reposted;
    setReposted(next);
    setReposts((n) => Math.max(0, n + (next ? 1 : -1)));
    startTransition(async () => {
      const r = await toggleRepostAction(post.id);
      setReposted(r.active);
      toast(r.active ? "Reposted to your timeline." : "Repost removed.");
      router.refresh();
    });
  }

  function bookmark() {
    if (!guard()) return;
    const next = !saved;
    setSaved(next);
    startTransition(async () => {
      const r = await toggleBookmarkAction(post.id);
      setSaved(r.active);
      toast(r.active ? "Saved to your bookmarks." : "Removed from bookmarks.", {
        action: r.active ? { label: "View", href: "/bookmarks" } : undefined,
      });
      router.refresh();
    });
  }

  async function share() {
    const url = `${window.location.origin}/${post.author.handle}/status/${post.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied to your clipboard.", { tone: "success" });
    } catch {
      toast("Couldn’t copy the link.", { tone: "error" });
    }
  }

  // A closed door should say so rather than fail silently on the way to the
  // server, so the reply button explains itself when the policy excludes you.
  const replyBlocked = signedIn && !post.can_reply;

  return (
    <div className={`flex max-w-[26rem] items-center justify-between ${className}`}>
      <ActionButton
        icon={<ReplyIcon size={18} />}
        count={post.reply_count}
        label={
          replyBlocked
            ? post.reply_policy === "followed"
              ? "Only people the author follows can reply"
              : "Only people mentioned can reply"
            : "Reply"
        }
        tone="accent"
        disabled={replyBlocked}
        onClick={() => {
          if (!guard()) return;
          composer.open({ replyTo: { id: post.id, handle: post.author.handle } });
        }}
      />

      <Menu
        align="start"
        trigger={({ toggle }) => (
          <ActionButton
            icon={<RepostIcon size={18} />}
            count={reposts}
            label={reposted ? "Undo repost" : "Repost"}
            tone="mint"
            active={reposted}
            onClick={() => (guard() ? toggle() : undefined)}
          />
        )}
      >
        {(close) => (
          <>
            <MenuItem
              icon={<RepostIcon />}
              onClick={() => {
                close();
                repost();
              }}
            >
              {reposted ? "Undo repost" : "Repost"}
            </MenuItem>
            <MenuItem
              icon={<QuoteIcon />}
              onClick={() => {
                close();
                composer.open({
                  quote: {
                    id: post.id,
                    body: post.body,
                    created_at: post.created_at,
                    author: {
                      id: post.author.id,
                      handle: post.author.handle,
                      name: post.author.name,
                      verified: post.author.verified,
                    },
                  },
                });
              }}
            >
              Quote this post
            </MenuItem>
          </>
        )}
      </Menu>

      <ActionButton
        icon={<HeartIcon size={18} filled={liked} />}
        count={likes}
        label={liked ? "Unlike" : "Like"}
        tone="rose"
        active={liked}
        pulse={pulse}
        onClick={like}
      />

      <ActionButton
        icon={<BookmarkIcon size={18} filled={saved} />}
        label={saved ? "Remove bookmark" : "Bookmark"}
        tone="sky"
        active={saved}
        onClick={bookmark}
      />

      <ActionButton
        icon={<ShareIcon size={18} />}
        label="Copy link"
        tone="sky"
        onClick={share}
      />
    </div>
  );
}
