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
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="text-meta font-semibold tracking-[0.1em] text-faint uppercase">
        Something broke
      </p>
      <h1 className="mt-2 text-display font-semibold tracking-[-0.028em]">
        This page didn’t load
      </h1>
      <p className="mt-2.5 max-w-sm text-body leading-relaxed text-muted">
        The error is on our side, not yours. Trying again usually sorts it.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn btn-primary">
          Try again
        </button>
        <Link href="/home" className="btn btn-secondary">
          Back to the feed
        </Link>
      </div>
      {error.digest ? (
        <p className="mt-6 text-meta text-faint">Reference: {error.digest}</p>
      ) : null}
    </div>
  );
}
