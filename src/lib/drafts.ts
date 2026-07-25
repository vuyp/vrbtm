/**
 * Composer drafts.
 *
 * Losing half-written text because a modal was dismissed is the kind of small
 * betrayal people remember, so every compose context keeps its own draft in
 * localStorage until it is actually posted.
 */
const PREFIX = "verbatim:draft:";

export function draftKey(target: {
  replyTo?: { id: string } | null;
  quote?: { id: string } | null;
}): string {
  if (target.replyTo) return `${PREFIX}reply:${target.replyTo.id}`;
  if (target.quote) return `${PREFIX}quote:${target.quote.id}`;
  return `${PREFIX}new`;
}

export function readDraft(key: string): string {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

export function writeDraft(key: string, body: string): void {
  try {
    if (body.trim()) localStorage.setItem(key, body);
    else localStorage.removeItem(key);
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

/** True when any unposted top-level draft is waiting. */
export function hasDraft(key: string): boolean {
  return readDraft(key).trim().length > 0;
}
