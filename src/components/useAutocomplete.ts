"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  composerSuggestionsAction,
  type Suggestion,
} from "@/lib/search-actions";

export type ActiveToken = {
  kind: "mention" | "topic";
  /** Text typed after the sigil, possibly empty. */
  query: string;
  /** Index of the sigil in the body. */
  start: number;
  /** Index just past the typed token. */
  end: number;
};

/**
 * Finds the `@handle` or `#topic` the caret is currently inside.
 *
 * A sigil only opens a picker at a word boundary, so an email address or a
 * mid-word `#` never triggers one, and a trailing space closes it.
 */
export function findActiveToken(body: string, caret: number): ActiveToken | null {
  let i = caret - 1;
  while (i >= 0) {
    const ch = body[i];
    if (ch === "@" || ch === "#") {
      const before = i > 0 ? body[i - 1] : "";
      if (before && /[\w@#/]/.test(before)) return null; // mid-word sigil
      const query = body.slice(i + 1, caret);
      if (!/^[\w]*$/.test(query)) return null;
      return {
        kind: ch === "@" ? "mention" : "topic",
        query,
        start: i,
        end: caret,
      };
    }
    if (/\s/.test(ch)) return null; // hit whitespace before any sigil
    if (!/[\w]/.test(ch)) return null; // punctuation ends the token
    i--;
  }
  return null;
}

/** Replace the active token with the chosen value, leaving a trailing space. */
export function applySuggestion(
  body: string,
  token: ActiveToken,
  value: string,
): { body: string; caret: number } {
  const sigil = token.kind === "mention" ? "@" : "#";
  const inserted = `${sigil}${value} `;
  const next = body.slice(0, token.start) + inserted + body.slice(token.end);
  return { body: next, caret: token.start + inserted.length };
}

/**
 * Drives the composer's inline picker: watches the caret, fetches matches, and
 * owns the highlighted index. The component keeps rendering concerns.
 */
export function useAutocomplete(
  body: string,
  textarea: React.RefObject<HTMLTextAreaElement | null>,
) {
  const [token, setToken] = useState<ActiveToken | null>(null);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [cursor, setCursor] = useState(0);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const requestId = useRef(0);
  // A restored draft ending in "@mira" shouldn't pop a picker before the person
  // has touched anything — only real interaction arms the autocomplete.
  const touched = useRef(false);

  const sync = useCallback(() => {
    const el = textarea.current;
    if (!el) return;
    touched.current = true;
    const next = findActiveToken(el.value, el.selectionStart ?? 0);
    setToken(next);
    if (!next) setDismissed(null);
  }, [textarea]);

  // Re-evaluate whenever the text changes; caret moves are handled by the
  // component's key/click handlers calling sync().
  useEffect(() => {
    const el = textarea.current;
    if (!touched.current || !el || document.activeElement !== el) return;
    const next = findActiveToken(el.value, el.selectionStart ?? 0);
    setToken(next);
    if (!next) setDismissed(null);
  }, [body, textarea]);

  const key = token ? `${token.kind}:${token.query}` : null;

  useEffect(() => {
    if (!token || dismissed === `${token.kind}:${token.start}`) {
      setItems([]);
      return;
    }
    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      const results = await composerSuggestionsAction(token.kind, token.query);
      if (id === requestId.current) {
        setItems(results);
        setCursor(0);
      }
    }, 90);
    return () => clearTimeout(timer);
  }, [key, dismissed]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = token !== null && items.length > 0;

  const dismiss = useCallback(() => {
    if (token) setDismissed(`${token.kind}:${token.start}`);
    setItems([]);
  }, [token]);

  const move = useCallback(
    (delta: number) => setCursor((c) => (c + delta + items.length) % items.length),
    [items.length],
  );

  return { open, token, items, cursor, setCursor, move, dismiss, sync };
}
