"use client";

import { useEffect, type ReactNode } from "react";
import { CloseIcon } from "./Icons";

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
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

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
        className={`animate-rise relative w-full ${width} overflow-hidden rounded-[22px] border border-line bg-canvas shadow-pop`}
      >
        {title ? (
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <h2 className="text-[15.5px] font-semibold">{title}</h2>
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
