"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="relative z-1 flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="wordmark text-[clamp(3rem,10vw,6rem)] leading-none text-accent">
        Hm.
      </p>
      <h1 className="mt-3 text-[21px] font-semibold tracking-[-0.02em]">
        Something went wrong on our side.
      </h1>
      <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-muted">
        The page couldn’t be rendered. Trying again usually sorts it.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-accent px-5 py-2.5 text-[14.5px] font-semibold text-on-accent transition hover:brightness-110"
        >
          Try again
        </button>
        <Link
          href="/home"
          className="rounded-full border border-line-strong px-5 py-2.5 text-[14.5px] font-semibold transition hover:bg-surface-2"
        >
          Back to the feed
        </Link>
      </div>
      {error.digest ? (
        <p className="mt-6 text-[12px] text-faint">Reference: {error.digest}</p>
      ) : null}
    </div>
  );
}
