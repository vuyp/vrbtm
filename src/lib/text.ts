export const MAX_POST_LENGTH = 500;

const TAG_RE = /(^|[^\w#/])#([\p{L}\p{N}_]{1,40})/gu;
const MENTION_RE = /(^|[^\w@/])@([a-zA-Z0-9_]{1,20})/g;
const URL_RE = /\bhttps?:\/\/[^\s<>"')]+/g;

/** Unique, lower-cased hashtags in a body, in first-appearance order. */
export function extractTags(body: string): string[] {
  const out = new Set<string>();
  for (const m of body.matchAll(TAG_RE)) out.add(m[2].toLowerCase());
  return [...out].slice(0, 8);
}

/** Unique, lower-cased @handles in a body. */
export function extractMentions(body: string): string[] {
  const out = new Set<string>();
  for (const m of body.matchAll(MENTION_RE)) out.add(m[2].toLowerCase());
  return [...out].slice(0, 12);
}

export type Token =
  | { kind: "text"; value: string }
  | { kind: "tag"; value: string; raw: string }
  | { kind: "mention"; value: string; raw: string }
  | { kind: "link"; value: string; raw: string };

/**
 * Split a body into renderable tokens. Deliberately single-pass over a merged
 * match list so overlapping patterns can't double-render a span.
 */
export function tokenize(body: string): Token[] {
  type Hit = { start: number; end: number; token: Token };
  const hits: Hit[] = [];

  for (const m of body.matchAll(URL_RE)) {
    const raw = m[0].replace(/[.,;:!?]+$/, "");
    hits.push({
      start: m.index!,
      end: m.index! + raw.length,
      token: { kind: "link", value: raw, raw },
    });
  }
  for (const m of body.matchAll(TAG_RE)) {
    const start = m.index! + m[1].length;
    hits.push({
      start,
      end: start + m[2].length + 1,
      token: { kind: "tag", value: m[2].toLowerCase(), raw: `#${m[2]}` },
    });
  }
  for (const m of body.matchAll(MENTION_RE)) {
    const start = m.index! + m[1].length;
    hits.push({
      start,
      end: start + m[2].length + 1,
      token: { kind: "mention", value: m[2], raw: `@${m[2]}` },
    });
  }

  hits.sort((a, b) => a.start - b.start);

  const tokens: Token[] = [];
  let cursor = 0;
  for (const hit of hits) {
    if (hit.start < cursor) continue; // overlapped by an earlier match
    if (hit.start > cursor)
      tokens.push({ kind: "text", value: body.slice(cursor, hit.start) });
    tokens.push(hit.token);
    cursor = hit.end;
  }
  if (cursor < body.length) tokens.push({ kind: "text", value: body.slice(cursor) });
  return tokens;
}

/** Weighted length — links always cost 23, the way real composers count. */
export function postLength(body: string): number {
  let length = body.length;
  for (const m of body.matchAll(URL_RE)) length += 23 - m[0].length;
  return Math.max(0, length);
}

export function excerpt(body: string, max = 140): string {
  const flat = body.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`;
}
