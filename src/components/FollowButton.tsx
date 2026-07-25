"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleFollowAction } from "@/lib/actions";
import { useToast } from "./Toast";

export function FollowButton({
  userId,
  handle,
  following,
  signedIn,
  size = "md",
  className = "",
}: {
  userId: string;
  handle: string;
  following: boolean;
  signedIn: boolean;
  size?: "sm" | "md";
  className?: string;
}) {
  const [active, setActive] = useState(following);
  const [hovered, setHovered] = useState(false);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => setActive(following), [following]);

  const label = active ? (hovered ? "Unfollow" : "Following") : "Follow";

  const dims =
    size === "sm" ? "px-3.5 py-1.5 text-[13.5px]" : "px-5 py-2 text-[14.5px]";

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!signedIn) {
          toast("Sign in to follow people.", {
            tone: "error",
            action: { label: "Sign in", href: "/login" },
          });
          return;
        }
        const next = !active;
        setActive(next);
        startTransition(async () => {
          const r = await toggleFollowAction(userId);
          setActive(r.active);
          toast(r.active ? `Following @${handle}.` : `Unfollowed @${handle}.`);
          router.refresh();
        });
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-pressed={active}
      className={`shrink-0 rounded-full font-semibold transition-all active:scale-[.97] ${dims} ${
        active
          ? hovered
            ? "border border-rose/40 bg-rose-soft text-rose"
            : "border border-line-strong bg-transparent text-ink"
          : "border border-transparent bg-ink text-canvas hover:opacity-88"
      } ${className}`}
    >
      {label}
    </button>
  );
}
