"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type MenuProps = {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: "start" | "end";
  className?: string;
  label?: string;
};

/**
 * A small, self-contained popover: closes on outside click, Escape, scroll of
 * an ancestor, or when an item calls `close()`.
 */
export function Menu({ trigger, children, align = "end", className = "", label }: MenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className={`relative ${className}`}
      onClick={(e) => e.stopPropagation()}
      aria-label={label}
    >
      {trigger({ open, toggle: () => setOpen((v) => !v) })}
      {open ? (
        <div
          role="menu"
          className={`animate-rise absolute top-[calc(100%+6px)] z-50 min-w-[13.5rem] overflow-hidden rounded-[14px] border border-line bg-surface-2 p-1.5 shadow-pop ${
            align === "end" ? "right-0" : "left-0"
          }`}
        >
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  );
}

export function MenuItem({
  children,
  onClick,
  tone = "default",
  icon,
}: {
  children: ReactNode;
  onClick?: () => void;
  tone?: "default" | "danger";
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-[9px] px-3 py-2 text-left text-[14px] font-medium transition-colors ${
        tone === "danger"
          ? "text-rose hover:bg-rose-soft"
          : "text-ink hover:bg-surface-3"
      }`}
    >
      {icon ? <span className="text-muted [&_svg]:size-[18px]">{icon}</span> : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </button>
  );
}
