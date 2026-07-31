"use client";

import { useEffect, useState } from "react";

/**
 * A hairline at the top of a long thread showing how much of it is behind you.
 *
 * Threads are the one surface here with an end worth knowing about — a feed is
 * infinite, so a progress bar would be a lie. Driven from a scroll listener
 * rather than an animation so it can't drift out of step with the page.
 */
export function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const scrollable = document.body.scrollHeight - window.innerHeight;
      // Nothing to scroll means nothing to report.
      setProgress(scrollable > 240 ? Math.min(window.scrollY / scrollable, 1) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  if (progress <= 0) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[2px] lg:hidden"
    >
      <div
        className="h-full origin-left bg-accent transition-[width] duration-150 ease-out"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
}
