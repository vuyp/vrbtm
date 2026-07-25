"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "./Avatar";
import { useToast } from "./Toast";
import { createPostAction } from "@/lib/actions";
import { MAX_POST_LENGTH, postLength } from "@/lib/text";
import { clearDraft, draftKey, readDraft, writeDraft } from "@/lib/drafts";
import type { FeedPost, QuotedPost, User } from "@/lib/types";
import { RelativeTime } from "./RelativeTime";
import { VerifiedBadge } from "./Icons";
import { applySuggestion, useAutocomplete } from "./useAutocomplete";
import { usePostStream } from "./PostStream";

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
          className={`tabular text-caption font-medium ${over ? "text-rose" : "text-ink"}`}
          aria-live="polite"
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
  /** Receives the created post so a feed can show it without a round trip. */
  onPosted?: (post: FeedPost) => void;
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
  const key = draftKey({ replyTo, quote });
  const [body, setBody] = useState("");
  const [focused, setFocused] = useState(false);
  const [restored, setRestored] = useState(false);
  const [pending, startTransition] = useTransition();
  const area = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();
  const router = useRouter();
  const stream = usePostStream();

  const ac = useAutocomplete(body, area);

  // Restore any unposted draft for this context.
  useEffect(() => {
    const saved = readDraft(key);
    if (saved) {
      setBody(saved);
      setRestored(true);
    }
  }, [key]);

  // Persist as you type, throttled so we aren't writing on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => writeDraft(key, body), 350);
    return () => clearTimeout(t);
  }, [body, key]);

  const used = postLength(body);
  const empty = body.trim().length === 0;
  const canPost = !pending && used <= MAX_POST_LENGTH && (!empty || !!quote);
  const expanded = focused || body.length > 0 || !compact || !!replyTo || !!quote;

  function choose(index: number) {
    const item = ac.items[index];
    if (!item || !ac.token) return;
    const next = applySuggestion(body, ac.token, item.value);
    setBody(next.body);
    requestAnimationFrame(() => {
      const el = area.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(next.caret, next.caret);
      ac.sync();
    });
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (ac.open) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        ac.move(1);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        ac.move(-1);
        return;
      }
      // Enter picks the highlighted suggestion rather than breaking the line.
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        choose(ac.cursor);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        ac.dismiss();
        return;
      }
    }
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      submit();
    }
  }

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
      clearDraft(key);
      setBody("");
      setRestored(false);
      setFocused(false);
      area.current?.blur();
      toast(replyTo ? "Your reply is live." : quote ? "Quoted." : "Posted to Verbatim.", {
        tone: "success",
        action: result.postId
          ? { label: "View", href: `/${viewer.handle}/status/${result.postId}` }
          : undefined,
      });
      if (result.post) {
        stream?.publish(result.post);
        onPosted?.(result.post);
      }
      router.refresh();
    });
  }

  return (
    <div className={`relative flex gap-3 ${pending ? "opacity-60" : ""} transition-opacity`}>
      <Avatar handle={viewer.handle} name={viewer.name} size={compact ? 40 : 44} />

      <div className="min-w-0 flex-1">
        {replyTo ? (
          <p className="mb-1.5 text-caption text-muted">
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
          onKeyUp={ac.sync}
          onClick={ac.sync}
          onKeyDown={onKeyDown}
          aria-label={replyTo ? "Write a reply" : "Write a post"}
          aria-autocomplete="list"
          aria-expanded={ac.open}
          placeholder={placeholder ?? (replyTo ? "Add your reply" : "What deserves saying?")}
          className="w-full resize-none border-0 bg-transparent py-1.5 text-lede tracking-[-0.011em] outline-none placeholder:text-faint"
          maxLength={MAX_POST_LENGTH * 3}
        />

        {ac.open ? (
          <ul
            role="listbox"
            aria-label={ac.token?.kind === "mention" ? "People" : "Topics"}
            className="animate-zoom absolute z-50 mt-1 max-h-64 w-[min(20rem,100%)] overflow-y-auto rounded-[14px] border border-line bg-surface-2 p-1.5 shadow-pop"
          >
            {ac.items.map((item, i) => (
              <li key={item.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={i === ac.cursor}
                  onMouseEnter={() => ac.setCursor(i)}
                  // mousedown fires before the textarea loses focus
                  onMouseDown={(e) => {
                    e.preventDefault();
                    choose(i);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left transition-colors ${
                    i === ac.cursor ? "bg-surface-3" : ""
                  }`}
                >
                  {item.handle ? (
                    <Avatar handle={item.handle} name={item.label} size={26} link={false} />
                  ) : (
                    <span className="grid size-[26px] place-items-center rounded-full bg-surface-3 text-caption text-accent">
                      #
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate text-ui font-medium">
                    {item.label}
                  </span>
                  <span className="shrink-0 text-meta text-faint">{item.detail}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {quote ? (
          <div className="mt-1 mb-2 rounded-[14px] border border-line bg-surface p-3">
            <div className="flex items-center gap-1.5 text-caption">
              <span className="font-semibold">{quote.author.name}</span>
              {quote.author.verified ? (
                <VerifiedBadge size={13} className="text-accent" />
              ) : null}
              <span className="text-muted">@{quote.author.handle}</span>
              <span className="text-faint">·</span>
              <RelativeTime ts={quote.created_at} className="text-muted" />
            </div>
            <p className="prose-post mt-1 text-caption text-muted">{quote.body}</p>
          </div>
        ) : null}

        {expanded ? (
          <div className="mt-1 flex items-center justify-between gap-3 border-t border-line pt-3">
            {restored && body.trim() ? (
              <p className="text-meta text-faint">Draft restored</p>
            ) : (
              <p className="hidden text-meta text-faint sm:block">
                <kbd className="rounded border border-line bg-surface-2 px-1 py-0.5 font-sans text-micro">
                  ⌘
                </kbd>
                <span className="mx-1">+</span>
                <kbd className="rounded border border-line bg-surface-2 px-1 py-0.5 font-sans text-micro">
                  ↵
                </kbd>
                <span className="ml-1.5">to post</span>
              </p>
            )}
            <div className="ml-auto flex items-center gap-3">
              {used > 0 ? <CharMeter used={used} /> : null}
              <button
                type="button"
                onClick={submit}
                disabled={!canPost}
                className="rounded-full bg-accent px-5 py-2 text-ui font-semibold text-on-accent transition enabled:hover:brightness-110 enabled:active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-40"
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
