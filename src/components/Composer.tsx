"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "./Avatar";
import { useToast } from "./Toast";
import { createPostAction } from "@/lib/actions";
import { MAX_POST_LENGTH, postLength } from "@/lib/text";
import type { QuotedPost, User } from "@/lib/types";
import { RelativeTime } from "./RelativeTime";
import { VerifiedBadge } from "./Icons";

/** Circular remaining-character meter — calm until it isn't. */
function CharMeter({ used }: { used: number }) {
  const remaining = MAX_POST_LENGTH - used;
  const ratio = Math.min(used / MAX_POST_LENGTH, 1);
  const r = 9;
  const circumference = 2 * Math.PI * r;
  const near = remaining <= 40;
  const over = remaining < 0;
  const stroke = over ? "var(--rose)" : near ? "#f0a63c" : "var(--accent)";

  return (
    <div className="flex items-center gap-2">
      {near ? (
        <span
          className={`tabular text-[13px] font-medium ${over ? "text-rose" : "text-ink"}`}
        >
          {remaining}
        </span>
      ) : null}
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
        <circle cx="12" cy="12" r={r} fill="none" stroke="var(--line-strong)" strokeWidth="2" />
        <circle
          cx="12"
          cy="12"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - Math.min(ratio, 1))}
          transform="rotate(-90 12 12)"
          style={{ transition: "stroke-dashoffset .25s ease, stroke .25s ease" }}
        />
      </svg>
    </div>
  );
}

export type ComposerProps = {
  viewer: Pick<User, "handle" | "name">;
  replyTo?: { id: string; handle: string } | null;
  quote?: QuotedPost | null;
  autoFocus?: boolean;
  compact?: boolean;
  placeholder?: string;
  onPosted?: (postId: string) => void;
};

export function Composer({
  viewer,
  replyTo = null,
  quote = null,
  autoFocus = false,
  compact = false,
  placeholder,
  onPosted,
}: ComposerProps) {
  const [body, setBody] = useState("");
  const [focused, setFocused] = useState(false);
  const [pending, startTransition] = useTransition();
  const area = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();
  const router = useRouter();

  const used = postLength(body);
  const empty = body.trim().length === 0;
  const canPost = !pending && used <= MAX_POST_LENGTH && (!empty || !!quote);
  const expanded = focused || body.length > 0 || !compact || !!replyTo || !!quote;

  function submit() {
    if (!canPost) return;
    const fd = new FormData();
    fd.set("body", body);
    if (replyTo) fd.set("replyTo", replyTo.id);
    if (quote) fd.set("quoteOf", quote.id);

    startTransition(async () => {
      const result = await createPostAction({}, fd);
      if (result.error) {
        toast(result.error, { tone: "error" });
        return;
      }
      setBody("");
      setFocused(false);
      area.current?.blur();
      toast(
        replyTo ? "Your reply is live." : quote ? "Quoted." : "Posted to Verbatim.",
        {
          tone: "success",
          action: result.postId
            ? { label: "View", href: `/${viewer.handle}/status/${result.postId}` }
            : undefined,
        },
      );
      router.refresh();
      if (result.postId) onPosted?.(result.postId);
    });
  }

  return (
    <div className={`flex gap-3 ${pending ? "opacity-60" : ""} transition-opacity`}>
      <Avatar handle={viewer.handle} name={viewer.name} size={compact ? 40 : 44} />

      <div className="min-w-0 flex-1">
        {replyTo ? (
          <p className="mb-1.5 text-[13.5px] text-muted">
            Replying to <span className="text-accent">@{replyTo.handle}</span>
          </p>
        ) : null}

        <textarea
          ref={area}
          value={body}
          autoFocus={autoFocus}
          rows={expanded ? 2 : 1}
          onChange={(e) => setBody(e.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={
            placeholder ?? (replyTo ? "Add your reply" : "What deserves saying?")
          }
          className="w-full resize-none border-0 bg-transparent py-1.5 text-[18px] leading-relaxed tracking-[-0.011em] outline-none placeholder:text-faint"
          maxLength={MAX_POST_LENGTH * 3}
        />

        {quote ? (
          <div className="mt-1 mb-2 rounded-[14px] border border-line bg-surface p-3">
            <div className="flex items-center gap-1.5 text-[13.5px]">
              <span className="font-semibold">{quote.author.name}</span>
              {quote.author.verified ? (
                <VerifiedBadge size={13} className="text-accent" />
              ) : null}
              <span className="text-muted">@{quote.author.handle}</span>
              <span className="text-faint">·</span>
              <RelativeTime ts={quote.created_at} className="text-muted" />
            </div>
            <p className="prose-post mt-1 text-[14px] text-muted">{quote.body}</p>
          </div>
        ) : null}

        {expanded ? (
          <div className="mt-1 flex items-center justify-between gap-3 border-t border-line pt-3">
            <p className="hidden text-[12.5px] text-faint sm:block">
              <kbd className="rounded border border-line bg-surface-2 px-1 py-0.5 font-sans text-[11px]">
                ⌘
              </kbd>
              <span className="mx-1">+</span>
              <kbd className="rounded border border-line bg-surface-2 px-1 py-0.5 font-sans text-[11px]">
                ↵
              </kbd>
              <span className="ml-1.5">to post</span>
            </p>
            <div className="ml-auto flex items-center gap-3">
              {used > 0 ? <CharMeter used={used} /> : null}
              <button
                type="button"
                onClick={submit}
                disabled={!canPost}
                className="rounded-full bg-accent px-5 py-2 text-[14.5px] font-semibold text-on-accent transition enabled:hover:brightness-110 enabled:active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {pending ? "Posting…" : replyTo ? "Reply" : "Post"}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
