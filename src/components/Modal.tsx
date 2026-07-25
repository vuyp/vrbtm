"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "./Icons";
import { lastFocusedOutsideDialog } from "@/lib/focus-history";

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function Modal({
  open,
  onClose,
  children,
  title,
  labelledBy,
  width = "max-w-[38rem]",
  align = "top",
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  labelledBy?: string;
  width?: string;
  align?: "top" | "center";
}) {
  const panel = useRef<HTMLDivElement>(null);
  const restoreTo = useRef<HTMLElement | null>(null);

  /*
   * Callers pass an inline `onClose`, so its identity changes on every parent
   * render. Depending on it directly made this effect tear down and re-run
   * constantly — restoring focus out of the open dialog and re-capturing the
   * wrong element to return to. The ref keeps the effect keyed to `open` alone.
   */
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    // Not `document.activeElement`: autoFocus inside the dialog has already
    // run by now, so that would restore focus to the dialog we're closing.
    restoreTo.current = lastFocusedOutsideDialog();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;

      // Trap Tab inside the dialog.
      const items = panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!items || items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      if (e.shiftKey && (active === first || !panel.current?.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);

    // If nothing inside claimed focus (no autoFocus), focus the panel itself.
    const timer = setTimeout(() => {
      if (!panel.current?.contains(document.activeElement)) {
        panel.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
      }
    }, 40);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      clearTimeout(timer);

      // Removing the dialog drops focus to <body>; restore on the next frame so
      // the browser has finished tearing it down before we take focus back.
      const target = restoreTo.current;
      if (target?.isConnected) {
        requestAnimationFrame(() => target.focus?.());
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex justify-center overflow-y-auto overscroll-contain px-4 py-[8vh] sm:px-6"
      style={{ alignItems: align === "center" ? "center" : "flex-start" }}
      role="dialog"
      aria-modal="true"
      aria-label={labelledBy ? undefined : title}
      aria-labelledby={labelledBy}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="animate-fade-in fixed inset-0 cursor-default bg-black/55 backdrop-blur-[3px]"
        tabIndex={-1}
      />
      <div
        ref={panel}
        className={`animate-rise relative w-full ${width} overflow-hidden rounded-[22px] border border-line bg-canvas shadow-pop`}
      >
        {title ? (
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <h2 className="text-ui font-semibold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid size-8 place-items-center rounded-full text-muted transition hover:bg-surface-2 hover:text-ink"
            >
              <CloseIcon size={19} />
            </button>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  );
}
