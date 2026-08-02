"use client";

import Link from "next/link";
import { useId } from "react";

export function LogoMark({ size = 32 }: { size?: number }) {
  // The gradient needs a document-unique id. Reusing one id across marks meant
  // `url(#…)` resolved to a copy inside a display:none sidebar, and the mobile
  // header painted nothing. useId is stable across SSR and hydration.
  const gradientId = useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden
      className="shrink-0"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="#b32d0f" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9.5" fill={`url(#${gradientId})`} />
      {/* A serif V that doubles as an open quotation mark. */}
      <path
        d="M8.6 10.2 15.9 23l7.5-12.8"
        fill="none"
        stroke="var(--on-accent)"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="8.2" r="1.45" fill="var(--on-accent)" opacity="0.9" />
    </svg>
  );
}

export function Logo({
  size = 32,
  showText = true,
  /**
   * Classes for the wordmark itself — this is how a caller hides the text at a
   * breakpoint. Rendering two whole Logos and hiding one doesn't work: `hidden`
   * is emitted before `inline-flex` in Tailwind's display group, so the
   * component's own `inline-flex` wins and both copies paint.
   */
  textClassName = "",
  className = "",
}: {
  size?: number;
  showText?: boolean;
  textClassName?: string;
  className?: string;
}) {
  return (
    <Link
      href="/"
      aria-label="Verbatim — home"
      className={`inline-flex items-center gap-2.5 transition-opacity hover:opacity-85 ${className}`}
    >
      <LogoMark size={size} />
      {showText ? (
        <span className={`wordmark text-[26px] leading-none ${textClassName}`}>
          Verbatim
        </span>
      ) : null}
    </Link>
  );
}
