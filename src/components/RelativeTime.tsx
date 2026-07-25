"use client";

import { useEffect, useState } from "react";
import { formatExact, formatRelative } from "@/lib/format";

/**
 * One shared ticker drives every timestamp on the page, so a feed of fifty
 * posts costs a single interval instead of fifty.
 */
const listeners = new Set<(t: number) => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(fn: (t: number) => void) {
  listeners.add(fn);
  if (!timer) {
    timer = setInterval(() => {
      const t = Date.now();
      for (const l of listeners) l(t);
    }, 30_000);
  }
  return () => {
    listeners.delete(fn);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

export function RelativeTime({
  ts,
  className = "",
  long = false,
}: {
  ts: number;
  className?: string;
  long?: boolean;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    return subscribe(setNow);
  }, []);

  return (
    <time
      dateTime={new Date(ts).toISOString()}
      title={formatExact(ts)}
      className={className}
      suppressHydrationWarning
    >
      {long ? formatExact(ts) : formatRelative(ts, now)}
    </time>
  );
}
