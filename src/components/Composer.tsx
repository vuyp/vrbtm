"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "./Avatar";
import { useToast } from "./Toast";
import { createPostAction, editPostAction } from "@/lib/actions";
import { MAX_POST_LENGTH, postLength } from "@/lib/text";
import { clearDraft, draftKey, readDraft, writeDraft } from "@/lib/drafts";
import { MAX_THREAD_PARTS } from "@/lib/validation";
import type { FeedPost, QuotedPost, ReplyPolicy, User } from "@/lib/types";
import { RelativeTime } from "./RelativeTime";
import {
  AtIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  GlobeIcon,
  PlusIcon,
  PollIcon,
  ThreadIcon,
  UsersIcon,
  VerifiedBadge,
} from "./Icons";
import { Menu } from "./Menu";
import { applySuggestion, useAutocomplete } from "./useAutocomplete";
import { usePostStream } from "./PostStream";
import { emptyPoll, PollComposer, type PollDraft } from "./PollComposer";

/** Circular remaining-character meter — calm until it isn't. */
function CharMeter({ used }: { used: number }) {
  const remaining = MAX_POST_LENGTH - used;
  const ratio = Math.min(used / MAX_POST_LENGTH, 1);
  const r = 9;
  const circumference = 2 * Math.PI * r;
  const near = remaining <= 40;
  const over = remaining < 0;
  const stroke = over ? "var(--rose)" : near ? "var(--amber)" : "var(--accent)";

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

const POLICIES: { value: ReplyPolicy; label: string; icon: React.ReactNode }[] = [
  { value: "everyone", label: "Everyone can reply", icon: <GlobeIcon size={16} /> },
  {
    value: "followed",
    label: "People you follow can reply",
    icon: <UsersIcon size={16} />,
  },
  { value: "mentioned", label: "Only people you mention", icon: <AtIcon size={16} /> },
];

/** The compact control that decides who may answer a post. */
function ReplyPolicyPicker({
  value,
  onChange,
}: {
  value: ReplyPolicy;
  onChange: (next: ReplyPolicy) => void;
}) {
  const current = POLICIES.find((p) => p.value === value) ?? POLICIES[0];
  return (
    <Menu
      align="start"
      trigger={({ toggle }) => (
        <button
          type="button"
          onClick={toggle}
          className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-meta font-medium text-accent transition-colors hover:bg-accent-soft"
        >
          {current.icon}
          <span className="hidden sm:inline">{current.label}</span>
          <ChevronDownIcon size={13} />
        </button>
      )}
    >
      {(close) => (
        <>
          {POLICIES.map((policy) => (
            <button
              key={policy.value}
              type="button"
              role="menuitem"
              onClick={() => {
                onChange(policy.value);
                close();
              }}
              className="flex w-full items-center gap-2.5 rounded-[9px] px-3 py-2 text-left text-ui font-medium transition-colors hover:bg-surface-3"
            >
              <span className="text-muted">{policy.icon}</span>
              <span className="min-w-0 flex-1">{policy.label}</span>
              {policy.value === value ? (
                <CheckIcon size={16} className="shrink-0 text-accent" />
              ) : null}
            </button>
          ))}
        </>
      )}
    </Menu>
  );
}

export type ComposerProps = {
  viewer: Pick<User, "handle" | "name">;
  replyTo?: { id: string; handle: string } | null;
  quote?: QuotedPost | null;
  /** Present when this composer is revising a post rather than writing one. */
  editing?: { id: string; body: string } | null;
  autoFocus?: boolean;
  compact?: boolean;
  placeholder?: string;
  /** Receives the created post so a feed can show it without a round trip. */
  onPosted?: (post: FeedPost) => void;
  onDone?: () => void;
};

export function Composer({
  viewer,
  replyTo = null,
  quote = null,
  editing = null,
  autoFocus = false,
  compact = false,
  placeholder,
  onPosted,
  onDone,
}: ComposerProps) {
  const key = draftKey({ replyTo, quote });
  const [body, setBody] = useState(editing?.body ?? "");
  const [parts, setParts] = useState<string[]>([]);
  const [poll, setPoll] = useState<PollDraft | null>(null);
  const [policy, setPolicy] = useState<ReplyPolicy>("everyone");
  const [focused, setFocused] = useState(false);
  const [restored, setRestored] = useState(false);
  const [active, setActive] = useState(0);
  const [pending, startTransition] = useTransition();
  const area = useRef<HTMLTextAreaElement>(null);
  const partRefs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const { toast } = useToast();
  const router = useRouter();
  const stream = usePostStream();

  const ac = useAutocomplete(body, area);

  // Restore any unposted draft for this context. Editing never restores — the
  // text on screen has to be what is actually published.
  useEffect(() => {
    if (editing) return;
    const saved = readDraft(key);
    if (saved.body || (saved.parts?.length ?? 0) > 0 || saved.poll) {
      setBody(saved.body);
      setParts(saved.parts ?? []);
      setPoll(saved.poll ?? null);
      setRestored(true);
    }
  }, [key, editing]);

  // Persist as you type, throttled so we aren't writing on every keystroke.
  useEffect(() => {
    if (editing) return;
    const t = setTimeout(() => writeDraft(key, { body, parts, poll }), 350);
    return () => clearTimeout(t);
  }, [body, parts, poll, key, editing]);

  const used = postLength(body);
  const partsUsed = parts.map(postLength);
  const overLimit = used > MAX_POST_LENGTH || partsUsed.some((n) => n > MAX_POST_LENGTH);
  const empty = body.trim().length === 0;
  const emptyPart = parts.some((p) => p.trim().length === 0);
  const canPost =
    !pending && !overLimit && !emptyPart && (!empty || (!!quote && !editing));
  const expanded =
    focused || body.length > 0 || !compact || !!replyTo || !!quote || !!editing;
  const isThread = parts.length > 0;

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

  function addPart() {
    if (parts.length + 1 >= MAX_THREAD_PARTS) return;
    const next = parts.length;
    setParts((current) => [...current, ""]);
    requestAnimationFrame(() => partRefs.current[next]?.focus());
  }

  function reset() {
    setBody("");
    setParts([]);
    setPoll(null);
    setPolicy("everyone");
    setRestored(false);
    setFocused(false);
    area.current?.blur();
  }

  function submit() {
    if (!canPost) return;

    if (editing) {
      startTransition(async () => {
        const result = await editPostAction(editing.id, body);
        if (result.error) {
          toast(result.error, { tone: "error" });
          return;
        }
        toast("Post updated — the previous wording is kept in its history.", {
          tone: "success",
        });
        onDone?.();
        router.refresh();
      });
      return;
    }

    const fd = new FormData();
    fd.set("body", body);
    if (replyTo) fd.set("replyTo", replyTo.id);
    if (quote) fd.set("quoteOf", quote.id);
    if (policy !== "everyone") fd.set("replyPolicy", policy);
    if (parts.length > 0) fd.set("parts", JSON.stringify(parts));
    if (poll) fd.set("poll", JSON.stringify(poll));

    startTransition(async () => {
      const result = await createPostAction({}, fd);
      if (result.error) {
        toast(result.error, { tone: "error" });
        return;
      }
      clearDraft(key);
      const partCount = parts.length + 1;
      reset();
      toast(
        replyTo
          ? "Your reply is live."
          : isThread
            ? `Thread posted — ${partCount} parts.`
            : quote
              ? "Quoted."
              : "Posted to Verbatim.",
        {
          tone: "success",
          action: result.postId
            ? { label: "View", href: `/${viewer.handle}/status/${result.postId}` }
            : undefined,
        },
      );
      if (result.post) {
        stream?.publish(result.post);
        onPosted?.(result.post);
      }
      onDone?.();
      router.refresh();
    });
  }

  return (
    <div className={`relative ${pending ? "opacity-60" : ""} transition-opacity`}>
      <div className="flex gap-3">
        <div className="flex shrink-0 flex-col items-center">
          <Avatar handle={viewer.handle} name={viewer.name} size={compact ? 40 : 44} />
          {isThread ? <span className="mt-1.5 w-px flex-1 bg-line" aria-hidden /> : null}
        </div>

        <div className="min-w-0 flex-1">
          {replyTo ? (
            <p className="mb-1.5 text-caption text-muted">
              Replying to <span className="text-accent">@{replyTo.handle}</span>
            </p>
          ) : null}
          {editing ? (
            <p className="mb-1.5 text-caption text-muted">
              Editing — the wording you replace stays on the record.
            </p>
          ) : null}

          <textarea
            ref={area}
            value={body}
            autoFocus={autoFocus}
            rows={expanded ? 2 : 1}
            onChange={(e) => setBody(e.target.value)}
            onFocus={() => {
              setFocused(true);
              setActive(0);
            }}
            onKeyUp={ac.sync}
            onClick={ac.sync}
            onKeyDown={onKeyDown}
            aria-label={
              editing ? "Edit your post" : replyTo ? "Write a reply" : "Write a post"
            }
            aria-autocomplete="list"
            aria-expanded={ac.open}
            placeholder={
              placeholder ?? (replyTo ? "Add your reply" : "What deserves saying?")
            }
            className="w-full resize-none border-0 bg-transparent py-1.5 text-lede tracking-[-0.011em] outline-none placeholder:text-faint"
            maxLength={MAX_POST_LENGTH * 3}
          />

          {ac.open && active === 0 ? (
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

          {poll ? (
            <PollComposer poll={poll} onChange={setPoll} onRemove={() => setPoll(null)} />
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
        </div>
      </div>

      {/* ── The rest of a thread, written in one sitting ─────────────────── */}
      {parts.map((part, i) => (
        <div key={i} className="mt-1 flex gap-3">
          <div className="flex shrink-0 flex-col items-center">
            <span
              aria-hidden
              className="tabular grid size-[var(--avatar)] place-items-center rounded-full border border-line bg-surface text-meta text-faint"
            >
              {i + 2}
            </span>
            {i < parts.length - 1 ? (
              <span className="mt-1.5 w-px flex-1 bg-line" aria-hidden />
            ) : null}
          </div>
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <textarea
              ref={(el) => {
                partRefs.current[i] = el;
              }}
              value={part}
              rows={2}
              onFocus={() => setActive(i + 1)}
              onChange={(e) =>
                setParts((current) =>
                  current.map((p, j) => (j === i ? e.target.value : p)),
                )
              }
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  submit();
                  return;
                }
                // Backspace in an empty part removes it, so a thread can be
                // un-made with the same key that made it.
                if (e.key === "Backspace" && part === "") {
                  e.preventDefault();
                  setParts((current) => current.filter((_, j) => j !== i));
                  requestAnimationFrame(() =>
                    (i === 0 ? area.current : partRefs.current[i - 1])?.focus(),
                  );
                }
              }}
              aria-label={`Thread part ${i + 2}`}
              placeholder="Keep going…"
              className="w-full min-w-0 resize-none border-0 bg-transparent py-1.5 text-lede tracking-[-0.011em] outline-none placeholder:text-faint"
              maxLength={MAX_POST_LENGTH * 3}
            />
            <div className="flex shrink-0 items-center gap-1 pt-2">
              {partsUsed[i] > MAX_POST_LENGTH - 60 ? (
                <CharMeter used={partsUsed[i]} />
              ) : null}
              <button
                type="button"
                onClick={() => setParts((current) => current.filter((_, j) => j !== i))}
                aria-label={`Remove part ${i + 2}`}
                className="grid size-7 place-items-center rounded-full text-faint transition-colors hover:bg-surface-2 hover:text-ink"
              >
                <CloseIcon size={15} />
              </button>
            </div>
          </div>
        </div>
      ))}

      {expanded ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <div className="flex min-w-0 items-center gap-1">
            {!editing && !replyTo && !quote ? (
              <>
                <button
                  type="button"
                  onClick={() => setPoll((p) => (p ? null : emptyPoll()))}
                  aria-pressed={!!poll}
                  title="Attach a poll"
                  aria-label="Attach a poll"
                  className={`grid size-8 place-items-center rounded-full transition-colors ${
                    poll
                      ? "bg-accent-soft text-accent"
                      : "text-muted hover:bg-accent-soft hover:text-accent"
                  }`}
                >
                  <PollIcon size={18} />
                </button>
                <button
                  type="button"
                  onClick={addPart}
                  disabled={parts.length + 1 >= MAX_THREAD_PARTS}
                  title="Continue as a thread"
                  aria-label="Continue as a thread"
                  className="grid size-8 place-items-center rounded-full text-muted transition-colors enabled:hover:bg-accent-soft enabled:hover:text-accent disabled:opacity-30"
                >
                  {isThread ? <PlusIcon size={18} /> : <ThreadIcon size={18} />}
                </button>
                <span aria-hidden className="mx-1 h-4 w-px bg-line" />
                <ReplyPolicyPicker value={policy} onChange={setPolicy} />
              </>
            ) : null}
          </div>

          <div className="ml-auto flex items-center gap-3">
            {restored && !editing && body.trim() ? (
              <p className="hidden text-meta text-faint sm:block">Draft restored</p>
            ) : (
              <p className="hidden text-meta text-faint sm:block">
                <kbd className="rounded border border-line bg-surface-2 px-1 py-0.5 font-sans text-micro">
                  ⌘
                </kbd>
                <span className="mx-1">+</span>
                <kbd className="rounded border border-line bg-surface-2 px-1 py-0.5 font-sans text-micro">
                  ↵
                </kbd>
              </p>
            )}
            {used > 0 ? <CharMeter used={used} /> : null}
            {editing ? (
              <button
                type="button"
                onClick={onDone}
                className="rounded-full border border-line px-4 py-2 text-ui font-semibold text-muted transition hover:bg-surface-2 hover:text-ink"
              >
                Cancel
              </button>
            ) : null}
            <button
              type="button"
              onClick={submit}
              disabled={!canPost}
              className="rounded-full bg-accent px-5 py-2 text-ui font-semibold text-on-accent transition enabled:hover:brightness-110 enabled:active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {pending
                ? "Working…"
                : editing
                  ? "Save changes"
                  : replyTo
                    ? "Reply"
                    : isThread
                      ? `Post ${parts.length + 1} parts`
                      : "Post"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
