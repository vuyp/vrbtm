"use client";

import { useId } from "react";
import {
  POLL_DURATIONS,
  POLL_MAX_OPTIONS,
  POLL_MIN_OPTIONS,
  POLL_OPTION_MAX_LENGTH,
} from "@/lib/validation";
import { CloseIcon, PlusIcon } from "./Icons";

export type PollDraft = { options: string[]; hours: number };

export const emptyPoll = (): PollDraft => ({ options: ["", ""], hours: 24 });

/**
 * The poll builder inside the composer.
 *
 * Deliberately looks like the poll it will become — same rounded rows, same
 * order — so nobody has to imagine the result from a form.
 */
export function PollComposer({
  poll,
  onChange,
  onRemove,
}: {
  poll: PollDraft;
  onChange: (next: PollDraft) => void;
  onRemove: () => void;
}) {
  const groupId = useId();

  const setOption = (index: number, value: string) => {
    const options = [...poll.options];
    options[index] = value.slice(0, POLL_OPTION_MAX_LENGTH);
    onChange({ ...poll, options });
  };

  const removeOption = (index: number) => {
    if (poll.options.length <= POLL_MIN_OPTIONS) return;
    onChange({ ...poll, options: poll.options.filter((_, i) => i !== index) });
  };

  return (
    <div className="mt-3 rounded-[16px] border border-line bg-surface/60 p-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="text-caption font-semibold tracking-[-0.01em]">Poll</h3>
        <button
          type="button"
          onClick={onRemove}
          className="rounded-full px-2.5 py-1 text-meta font-medium text-muted transition-colors hover:bg-rose-soft hover:text-rose"
        >
          Remove poll
        </button>
      </div>

      <ul className="flex flex-col gap-2">
        {poll.options.map((option, i) => (
          <li key={`${groupId}-${i}`} className="flex items-center gap-2">
            <span
              aria-hidden
              className="tabular w-4 shrink-0 text-center text-meta text-faint"
            >
              {i + 1}
            </span>
            <input
              value={option}
              onChange={(e) => setOption(i, e.target.value)}
              placeholder={`Choice ${i + 1}`}
              aria-label={`Poll choice ${i + 1}`}
              maxLength={POLL_OPTION_MAX_LENGTH}
              className="min-w-0 flex-1 rounded-full border border-line bg-canvas px-3.5 py-2 text-ui outline-none transition-colors placeholder:text-faint focus:border-accent-line"
            />
            {option.length > POLL_OPTION_MAX_LENGTH - 10 ? (
              <span className="tabular shrink-0 text-micro text-faint">
                {POLL_OPTION_MAX_LENGTH - option.length}
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => removeOption(i)}
              disabled={poll.options.length <= POLL_MIN_OPTIONS}
              aria-label={`Remove choice ${i + 1}`}
              className="grid size-7 shrink-0 place-items-center rounded-full text-faint transition-colors enabled:hover:bg-surface-3 enabled:hover:text-ink disabled:opacity-25"
            >
              <CloseIcon size={15} />
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <button
          type="button"
          onClick={() => onChange({ ...poll, options: [...poll.options, ""] })}
          disabled={poll.options.length >= POLL_MAX_OPTIONS}
          className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-meta font-medium transition-colors enabled:hover:border-accent-line enabled:hover:text-accent disabled:opacity-40"
        >
          <PlusIcon size={14} />
          Add choice
        </button>

        <label className="flex items-center gap-2 text-meta text-muted">
          Runs for
          <select
            value={poll.hours}
            onChange={(e) => onChange({ ...poll, hours: Number(e.target.value) })}
            aria-label="How long the poll runs"
            className="rounded-full border border-line bg-canvas px-3 py-1.5 text-meta font-medium text-ink outline-none focus:border-accent-line"
          >
            {POLL_DURATIONS.map((d) => (
              <option key={d.hours} value={d.hours}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
