"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeftIcon } from "./Icons";
import { LogoMark } from "./Logo";

export function BackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.back()}
      aria-label="Go back"
      className="-ml-1.5 grid size-8 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-surface-2"
    >
      <ArrowLeftIcon size={19} />
    </button>
  );
}

/**
 * The sticky column header. Frosted rather than solid so content scrolling
 * beneath it stays faintly visible — the page keeps its sense of depth.
 */
export function PageHeader({
  title,
  subtitle,
  back = false,
  right,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: boolean;
  right?: ReactNode;
  /** Tab strip or filter row rendered below the title. */
  children?: ReactNode;
}) {
  return (
    <header className="glass sticky top-0 z-30 border-b border-line">
      <div className="flex h-[var(--header-h)] items-center gap-3 px-4 sm:px-5">
        {back ? <BackButton /> : null}
        <Link href="/home" aria-label="Verbatim home" className="lg:hidden">
          <LogoMark size={26} />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lede font-semibold tracking-[-0.016em]">
            {title}
          </h1>
          {subtitle ? (
            <p className="truncate text-meta text-muted">{subtitle}</p>
          ) : null}
        </div>
        {right ? <div className="shrink-0">{right}</div> : null}
      </div>
      {children}
    </header>
  );
}

export function Tabs({
  items,
  current,
}: {
  items: { href: string; label: string }[];
  current: string;
}) {
  return (
    <nav className="flex overflow-x-auto">
      {items.map((item) => {
        const active = item.href === current;
        return (
          <Link
            key={item.href}
            href={item.href}
            scroll={false}
            aria-current={active ? "page" : undefined}
            className={`relative flex h-[var(--tabs-h)] flex-1 shrink-0 items-center justify-center px-4 text-ui whitespace-nowrap transition-colors ${
              active ? "font-semibold text-ink" : "text-muted hover:bg-surface-2"
            }`}
          >
            {item.label}
            {active ? (
              <span
                aria-hidden
                className="absolute inset-x-0 bottom-0 mx-auto h-[2.5px] w-10 rounded-t-full bg-accent"
              />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
