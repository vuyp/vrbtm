"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Avatar } from "./Avatar";
import { FollowButton } from "./FollowButton";
import { VerifiedBadge } from "./Icons";
import { userPreviewAction } from "@/lib/search-actions";
import { formatCount } from "@/lib/format";
import type { UserCard } from "@/lib/types";

const OPEN_DELAY = 420;
const CLOSE_DELAY = 220;

/** Cached across mounts — a feed shows the same handful of authors repeatedly. */
const cache = new Map<string, UserCard | null>();

/**
 * Wraps a name or portrait so pointer users can size someone up — bio, reach,
 * whether they follow you — without leaving the page they're reading.
 *
 * Hover-only by design: on touch, tapping the name should just open the
 * profile, so no card is rendered and nothing gets in the way.
 */
export function UserHoverCard({
  handle,
  signedIn,
  children,
  className = "",
}: {
  handle: string;
  signedIn: boolean;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<UserCard | null>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (openTimer.current) clearTimeout(openTimer.current);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  function scheduleOpen() {
    if (window.matchMedia("(hover: none)").matches) return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    openTimer.current = setTimeout(async () => {
      if (cache.has(handle)) {
        setUser(cache.get(handle) ?? null);
      } else {
        const result = await userPreviewAction(handle);
        cache.set(handle, result);
        setUser(result);
      }
      setOpen(true);
    }, OPEN_DELAY);
  }

  function scheduleClose() {
    if (openTimer.current) clearTimeout(openTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY);
  }

  return (
    <span
      className={`relative inline-flex ${className}`}
      // Lift the trigger above sibling rows for as long as the card is open.
      style={open ? { zIndex: 60 } : undefined}
      onMouseEnter={scheduleOpen}
      onMouseLeave={scheduleClose}
    >
      {children}

      {open && user ? (
        <span
          role="tooltip"
          onClick={(e) => e.stopPropagation()}
          className="animate-zoom absolute top-[calc(100%+8px)] left-0 z-50 block w-[19rem] cursor-default rounded-[16px] border border-line bg-surface-2 p-4 shadow-pop"
        >
          <span className="flex items-start justify-between gap-3">
            <Avatar handle={user.handle} name={user.name} size={48} link={false} />
            {user.is_self ? null : (
              <FollowButton
                userId={user.id}
                handle={user.handle}
                following={!!user.is_following}
                signedIn={signedIn}
                size="sm"
              />
            )}
          </span>

          <Link
            href={`/${user.handle}`}
            className="mt-2.5 flex items-center gap-1 text-ui font-semibold hover:underline"
          >
            <span className="truncate">{user.name}</span>
            {user.verified ? (
              <VerifiedBadge size={14} className="shrink-0 text-verified" />
            ) : null}
          </Link>

          <span className="flex items-center gap-1.5">
            <span className="text-caption text-muted">@{user.handle}</span>
            {user.follows_you ? (
              <span className="rounded-[5px] border border-line px-1.5 py-0.5 text-micro font-medium text-muted">
                Follows you
              </span>
            ) : null}
          </span>

          {user.bio ? (
            <span className="mt-2 block line-clamp-3 text-caption leading-snug text-muted">
              {user.bio}
            </span>
          ) : null}

          <span className="mt-2.5 flex gap-4 text-caption text-muted">
            <Link href={`/${user.handle}/following`} className="hover:underline">
              <b className="tabular font-semibold text-ink">
                {formatCount(user.following_count)}
              </b>{" "}
              Following
            </Link>
            <Link href={`/${user.handle}/followers`} className="hover:underline">
              <b className="tabular font-semibold text-ink">
                {formatCount(user.follower_count)}
              </b>{" "}
              {user.follower_count === 1 ? "Follower" : "Followers"}
            </Link>
          </span>
        </span>
      ) : null}
    </span>
  );
}
