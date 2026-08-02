/**
 * Remembers the last element focused *outside* a dialog.
 *
 * A dialog can't simply read `document.activeElement` when it mounts: React
 * applies `autoFocus` during commit, before effects run, so by then the
 * dialog's own field already holds focus and the modal would "restore" to
 * itself. Watching focus as it moves — and ignoring anything inside a dialog —
 * gives every modal a correct place to hand focus back to, no matter what
 * opened it.
 */
let lastOutside: HTMLElement | null = null;

if (typeof document !== "undefined") {
  document.addEventListener(
    "focusin",
    (event) => {
      const el = event.target as HTMLElement | null;
      if (!el || typeof el.closest !== "function") return;
      if (el.closest('[role="dialog"]')) return;
      lastOutside = el;
    },
    true,
  );
}

export function lastFocusedOutsideDialog(): HTMLElement | null {
  return lastOutside;
}
