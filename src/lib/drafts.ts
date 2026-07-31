/**
 * Composer drafts.
 *
 * Losing half-written text because a modal was dismissed is the kind of small
 * betrayal people remember, so every compose context keeps its own draft in
 * localStorage until it is actually posted. A draft is the whole composer
 * state — thread parts and poll included — not just the first textarea.
 */
const PREFIX = "verbatim:draft:";

export type Draft = {
  /** The first (or only) part. */
  body: string;
  /** Subsequent parts of a thread, in order. */
  parts?: string[];
  poll?: { options: string[]; hours: number } | null;
};

export function draftKey(target: {
  replyTo?: { id: string } | null;
  quote?: { id: string } | null;
}): string {
  if (target.replyTo) return `${PREFIX}reply:${target.replyTo.id}`;
  if (target.quote) return `${PREFIX}quote:${target.quote.id}`;
  return `${PREFIX}new`;
}

const EMPTY: Draft = { body: "", parts: [], poll: null };

export function readDraft(key: string): Draft {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return EMPTY;
    // Drafts written by an earlier version were a bare string.
    if (!raw.startsWith("{")) return { ...EMPTY, body: raw };
    const parsed = JSON.parse(raw) as Partial<Draft>;
    return {
      body: typeof parsed.body === "string" ? parsed.body : "",
      parts: Array.isArray(parsed.parts) ? parsed.parts.map(String) : [],
      poll: parsed.poll ?? null,
    };
  } catch {
    return EMPTY;
  }
}

/** True when there is anything in this draft worth keeping. */
export function draftIsEmpty(draft: Draft): boolean {
  return (
    draft.body.trim().length === 0 &&
    (draft.parts ?? []).every((p) => p.trim().length === 0) &&
    !draft.poll
  );
}

export function writeDraft(key: string, draft: Draft): void {
  try {
    if (draftIsEmpty(draft)) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(draft));
  } catch {
    /* private mode or storage full — drafts are a convenience, not a contract */
  }
}

export function clearDraft(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignored */
  }
}

/** True when any unposted draft is waiting under this key. */
export function hasDraft(key: string): boolean {
  return !draftIsEmpty(readDraft(key));
}
