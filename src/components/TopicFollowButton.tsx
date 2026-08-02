"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleTopicFollowAction } from "@/lib/actions";
import { useToast } from "./Toast";
import { CheckIcon, PlusIcon } from "./Icons";

/**
 * Following a topic is the same gesture as following a person, so it gets the
 * same button — including the hover-to-unfollow behaviour, which is the only
 * way a "Following" state can also be a control.
 */
export function TopicFollowButton({
  tag,
  following,
  signedIn,
  size = "md",
  className = "",
}: {
  tag: string;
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

  const label = active ? (hovered ? "Unfollow" : "Following") : "Follow topic";
  const dims = size === "sm" ? "px-3 py-1 text-meta" : "px-4 py-2 text-ui";

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!signedIn) {
          toast("Sign in to follow topics.", {
            tone: "error",
            action: { label: "Sign in", href: "/login" },
          });
          return;
        }
        const next = !active;
        setActive(next);
        startTransition(async () => {
          const r = await toggleTopicFollowAction(tag);
          setActive(r.active);
          toast(
            r.active
              ? `Following #${tag} — it will show up in your Topics feed.`
              : `Unfollowed #${tag}.`,
          );
          router.refresh();
        });
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold transition-all active:scale-[.97] ${dims} ${
        active
          ? hovered
            ? "border border-rose/40 bg-rose-soft text-rose"
            : "border border-line-strong bg-transparent text-ink"
          : "border border-accent-line bg-accent-soft text-accent hover:bg-accent hover:text-on-accent"
      } ${className}`}
    >
      {active && !hovered ? <CheckIcon size={14} /> : null}
      {!active ? <PlusIcon size={14} /> : null}
      {label}
    </button>
  );
}
