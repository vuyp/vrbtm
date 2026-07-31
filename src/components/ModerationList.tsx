"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "./Avatar";
import { useToast } from "./Toast";
import { toggleBlockAction, toggleMuteAction } from "@/lib/actions";
import type { UserCard } from "@/lib/types";
import { VerifiedBadge } from "./Icons";

/**
 * The muted and blocked lists.
 *
 * Anything that can be switched on quietly from a menu has to be as easy to
 * find and switch off again, otherwise the product accumulates decisions
 * nobody can remember making.
 */
export function ModerationList({
  users,
  kind,
}: {
  users: UserCard[];
  kind: "muted" | "blocked";
}) {
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();

  const visible = users.filter((u) => !removed.has(u.id));

  if (visible.length === 0) {
    return (
      <p className="rounded-[14px] border border-dashed border-line px-4 py-6 text-center text-ui text-muted">
        {kind === "muted"
          ? "You haven’t muted anyone. Muting hides someone’s posts from your feeds without telling them."
          : "You haven’t blocked anyone. Blocking is mutual — neither of you sees the other."}
      </p>
    );
  }

  return (
    <ul className="overflow-hidden rounded-[14px] border border-line">
      {visible.map((user) => (
        <li
          key={user.id}
          className="flex items-center gap-3 border-b border-line bg-surface/60 px-4 py-3 last:border-b-0"
        >
          <Avatar handle={user.handle} name={user.name} size={38} />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1 truncate text-ui font-semibold">
              {user.name}
              {user.verified ? (
                <VerifiedBadge size={13} className="shrink-0 text-accent" />
              ) : null}
            </p>
            <p className="truncate text-meta text-muted">@{user.handle}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRemoved((current) => new Set(current).add(user.id));
              startTransition(async () => {
                if (kind === "muted") await toggleMuteAction(user.id);
                else await toggleBlockAction(user.id);
                toast(
                  kind === "muted"
                    ? `Unmuted @${user.handle}.`
                    : `Unblocked @${user.handle}.`,
                );
                router.refresh();
              });
            }}
            className="shrink-0 rounded-full border border-line-strong px-3.5 py-1.5 text-caption font-semibold transition hover:bg-surface-2"
          >
            {kind === "muted" ? "Unmute" : "Unblock"}
          </button>
        </li>
      ))}
    </ul>
  );
}
