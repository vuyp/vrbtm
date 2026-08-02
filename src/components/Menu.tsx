"use client";

import Link from "next/link";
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
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const items = [
        ...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []),
      ];
      if (items.length === 0) return;
      e.preventDefault();
      const at = items.indexOf(document.activeElement as HTMLElement);
      const step = e.key === "ArrowDown" ? 1 : -1;
      const next = at < 0 ? (step > 0 ? 0 : items.length - 1) : at + step;
      items[(next + items.length) % items.length]?.focus();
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
  href,
  tone = "default",
  icon,
}: {
  children: ReactNode;
  onClick?: () => void;
  /** Renders a real link, so the item can be middle-clicked or copied. */
  href?: string;
  tone?: "default" | "danger";
  icon?: ReactNode;
}) {
  const className = `flex w-full items-center gap-2.5 rounded-[9px] px-3 py-2 text-left text-ui font-medium transition-colors ${
    tone === "danger" ? "text-rose hover:bg-rose-soft" : "text-ink hover:bg-surface-3"
  }`;

  const inner = (
    <>
      {icon ? <span className="text-muted [&_svg]:size-[18px]">{icon}</span> : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </>
  );

  if (href) {
    return (
      <Link href={href} role="menuitem" onClick={onClick} className={className}>
        {inner}
      </Link>
    );
  }

  return (
    <button type="button" role="menuitem" onClick={onClick} className={className}>
      {inner}
    </button>
  );
}
