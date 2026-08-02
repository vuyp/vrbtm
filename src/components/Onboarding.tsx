"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "./Avatar";
import { Sparkline } from "./Sparkline";
import { completeOnboardingAction, skipOnboardingAction } from "@/lib/actions";
import { formatCount } from "@/lib/format";
import type { Trend, UserCard } from "@/lib/types";
import { CheckIcon, PlusIcon, VerifiedBadge } from "./Icons";

/**
 * What a new account does first.
 *
 * An empty feed is the fastest way to lose someone, and the old fix — silently
 * following the three biggest accounts on sign-up — decided for them. This
 * asks instead, in two steps, with everything pre-selected so agreeing is one
 * click and disagreeing is possible.
 */
export function Onboarding({
  people,
  topics,
  name,
}: {
  people: UserCard[];
  topics: Trend[];
  name: string;
}) {
  const [step, setStep] = useState(0);
  const [handles, setHandles] = useState<Set<string>>(
    () => new Set(people.slice(0, 3).map((p) => p.handle)),
  );
  const [tags, setTags] = useState<Set<string>>(
    () => new Set(topics.slice(0, 3).map((t) => t.tag)),
  );
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const toggle = <T,>(set: Set<T>, value: T): Set<T> => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  };

  function finish() {
    startTransition(async () => {
      await completeOnboardingAction({
        handles: [...handles],
        tags: [...tags],
      });
      router.push("/home");
      router.refresh();
    });
  }

  function skip() {
    startTransition(async () => {
      await skipOnboardingAction();
      router.push("/home");
      router.refresh();
    });
  }

  return (
    <div className="mx-auto w-full max-w-[38rem] px-5 py-10">
      <header>
        <p className="text-meta font-semibold tracking-wide text-accent uppercase">
          Step {step + 1} of 2
        </p>
        <h1 className="wordmark mt-2 text-[34px] tracking-[-0.02em]">
          {step === 0 ? `Welcome, ${name}.` : "What are you here for?"}
        </h1>
        <p className="mt-2 text-lede leading-relaxed text-muted">
          {step === 0
            ? "Pick a few people to start with. You can unfollow any of them the moment they bore you."
            : "Follow a topic and everything written under it reaches you, whoever wrote it."}
        </p>
      </header>

      {step === 0 ? (
        <ul className="mt-6 flex flex-col gap-2">
          {people.map((person) => {
            const chosen = handles.has(person.handle);
            return (
              <li key={person.id}>
                <button
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => setHandles((c) => toggle(c, person.handle))}
                  className={`flex w-full items-center gap-3 rounded-[16px] border px-4 py-3 text-left transition-all ${
                    chosen
                      ? "border-accent-line bg-accent-soft"
                      : "border-line bg-surface/60 hover:border-line-strong"
                  }`}
                >
                  <Avatar
                    handle={person.handle}
                    name={person.name}
                    size={44}
                    link={false}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1 text-body font-semibold">
                      <span className="truncate">{person.name}</span>
                      {person.verified ? (
                        <VerifiedBadge size={14} className="shrink-0 text-accent" />
                      ) : null}
                    </span>
                    <span className="block truncate text-meta text-muted">
                      @{person.handle} · {formatCount(person.follower_count)} followers
                    </span>
                    {person.bio ? (
                      <span className="mt-0.5 line-clamp-2 block text-caption leading-snug text-muted">
                        {person.bio}
                      </span>
                    ) : null}
                  </span>
                  <span
                    aria-hidden
                    className={`grid size-7 shrink-0 place-items-center rounded-full border transition-colors ${
                      chosen
                        ? "border-accent bg-accent text-on-accent"
                        : "border-line text-faint"
                    }`}
                  >
                    {chosen ? <CheckIcon size={15} /> : <PlusIcon size={15} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className="mt-6 grid gap-2 sm:grid-cols-2">
          {topics.map((topic) => {
            const chosen = tags.has(topic.tag);
            return (
              <li key={topic.tag}>
                <button
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => setTags((c) => toggle(c, topic.tag))}
                  className={`flex w-full items-center gap-3 rounded-[14px] border px-3.5 py-3 text-left transition-all ${
                    chosen
                      ? "border-accent-line bg-accent-soft"
                      : "border-line bg-surface/60 hover:border-line-strong"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body font-semibold">
                      #{topic.tag}
                    </span>
                    <span className="text-meta text-muted">
                      {formatCount(topic.posts)} posts · {formatCount(topic.authors)}{" "}
                      {topic.authors === 1 ? "voice" : "voices"}
                    </span>
                  </span>
                  <Sparkline values={topic.spark ?? []} width={44} height={20} />
                  <span
                    aria-hidden
                    className={`grid size-6 shrink-0 place-items-center rounded-full border transition-colors ${
                      chosen
                        ? "border-accent bg-accent text-on-accent"
                        : "border-line text-faint"
                    }`}
                  >
                    {chosen ? <CheckIcon size={13} /> : <PlusIcon size={13} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-8 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={step === 0 ? skip : () => setStep(0)}
          disabled={pending}
          className="rounded-full px-4 py-2.5 text-ui font-medium text-muted transition-colors hover:text-ink disabled:opacity-50"
        >
          {step === 0 ? "Skip for now" : "Back"}
        </button>

        <button
          type="button"
          onClick={step === 0 ? () => setStep(1) : finish}
          disabled={pending}
          className="rounded-full bg-accent px-6 py-2.5 text-ui font-semibold text-on-accent transition enabled:hover:brightness-110 enabled:active:scale-[.98] disabled:opacity-50"
        >
          {pending
            ? "Setting up…"
            : step === 0
              ? `Continue${handles.size > 0 ? ` with ${handles.size}` : ""}`
              : "Start reading"}
        </button>
      </div>

      <p className="mt-4 text-center text-meta text-faint">
        Nothing here is permanent. Everything is one click to undo.
      </p>
    </div>
  );
}
