"use client";

import { useEffect, useState, useTransition } from "react";
import { voteAction } from "@/lib/actions";
import { formatCount } from "@/lib/format";
import type { Poll } from "@/lib/types";
import { useToast } from "./Toast";
import { CheckIcon } from "./Icons";

/** "closes in 4h" · "closed" — the one fact a poll must never get wrong. */
function closingLabel(closesAt: number, closed: boolean): string {
  if (closed) return "Final result";
  const ms = closesAt - Date.now();
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `${Math.max(minutes, 1)}m left`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h left`;
  return `${Math.round(hours / 24)}d left`;
}

/**
 * A poll.
 *
 * Before you vote it is a list of buttons; after, it's a chart. The two states
 * share a layout so answering doesn't make the row jump — the bar grows behind
 * the label that was already there.
 */
export function PollCard({
  postId,
  poll,
  signedIn,
  isAuthor,
}: {
  postId: string;
  poll: Poll;
  signedIn: boolean;
  isAuthor: boolean;
}) {
  const [options, setOptions] = useState(poll.options);
  const [total, setTotal] = useState(poll.total);
  const [voted, setVoted] = useState<string | null>(poll.voted_option_id);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  // Re-sync when the server sends a fresher copy of this post.
  useEffect(() => {
    setOptions(poll.options);
    setTotal(poll.total);
    setVoted(poll.voted_option_id);
  }, [poll]);

  const closed = poll.closes_at <= Date.now();
  // The author sees the standings for their own question without voting in it.
  const revealed = voted !== null || closed || isAuthor;
  const leader = revealed
    ? options.reduce((best, o) => (o.vote_count > best.vote_count ? o : best), options[0])
    : null;

  function vote(optionId: string) {
    if (!signedIn) {
      toast("Sign in to vote.", {
        tone: "error",
        action: { label: "Sign in", href: "/login" },
      });
      return;
    }
    if (voted || closed || pending) return;

    // Optimistic: the answer is on screen before the round trip finishes.
    setVoted(optionId);
    setTotal((n) => n + 1);
    setOptions((current) =>
      current.map((o) =>
        o.id === optionId ? { ...o, vote_count: o.vote_count + 1 } : o,
      ),
    );

    startTransition(async () => {
      const result = await voteAction(postId, optionId);
      if (!result.ok) {
        // Put it back exactly as it was rather than guessing.
        setVoted(poll.voted_option_id);
        setTotal(poll.total);
        setOptions(poll.options);
        toast(result.error ?? "That vote didn’t go through.", { tone: "error" });
        return;
      }
      if (result.options) {
        setOptions((current) =>
          current.map((o) => ({
            ...o,
            vote_count:
              result.options?.find((r) => r.id === o.id)?.vote_count ?? o.vote_count,
          })),
        );
      }
      if (typeof result.total === "number") setTotal(result.total);
      setVoted(result.votedOptionId ?? optionId);
    });
  }

  return (
    <div
      className="mt-3"
      onClick={(e) => e.stopPropagation()}
      role="group"
      aria-label="Poll"
    >
      <ul className="flex flex-col gap-1.5">
        {options.map((option) => {
          const share = total > 0 ? option.vote_count / total : 0;
          const mine = voted === option.id;
          const winning = revealed && leader?.id === option.id && total > 0;

          if (!revealed) {
            return (
              <li key={option.id}>
                <button
                  type="button"
                  onClick={() => vote(option.id)}
                  disabled={pending}
                  className="w-full rounded-full border border-accent-line px-4 py-2 text-center text-ui font-medium text-accent transition-colors hover:bg-accent-soft disabled:opacity-60"
                >
                  {option.label}
                </button>
              </li>
            );
          }

          return (
            <li
              key={option.id}
              className="relative overflow-hidden rounded-[10px] border border-line bg-surface/50"
            >
              <span
                aria-hidden
                className={`absolute inset-y-0 left-0 origin-left ${
                  winning ? "bg-accent-soft" : "bg-surface-3"
                }`}
                style={{
                  width: `${Math.max(share * 100, 1.5)}%`,
                  animation: "grow .6s cubic-bezier(.22,1,.36,1) backwards",
                }}
              />
              <div className="relative flex items-center gap-2 px-3 py-2 text-ui">
                <span
                  className={`min-w-0 flex-1 truncate ${
                    winning ? "font-semibold" : ""
                  }`}
                >
                  {option.label}
                </span>
                {mine ? (
                  <CheckIcon size={15} className="shrink-0 text-accent" />
                ) : null}
                <span className="tabular shrink-0 text-caption text-muted">
                  {Math.round(share * 100)}%
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-2 flex items-center gap-1.5 text-meta text-muted">
        <span className="tabular">
          {formatCount(total)} {total === 1 ? "vote" : "votes"}
        </span>
        <span aria-hidden>·</span>
        <span className={closed ? "" : "text-accent"}>
          {closingLabel(poll.closes_at, closed)}
        </span>
        {revealed && !voted && !closed ? (
          <>
            <span aria-hidden>·</span>
            <span>you haven’t voted</span>
          </>
        ) : null}
      </p>
    </div>
  );
}
