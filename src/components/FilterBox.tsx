"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CloseIcon, SearchIcon } from "./Icons";

/**
 * Filters a list that is already on screen, as opposed to SearchBox which goes
 * somewhere. It types straight into the URL — debounced, and replacing rather
 * than pushing, so filtering doesn't fill the back button with keystrokes.
 */
export function FilterBox({
  initial = "",
  basePath,
  placeholder = "Filter",
  className = "",
}: {
  initial?: string;
  basePath: string;
  placeholder?: string;
  className?: string;
}) {
  const [value, setValue] = useState(initial);
  const router = useRouter();
  const first = useRef(true);

  useEffect(() => setValue(initial), [initial]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      const q = value.trim();
      router.replace(q ? `${basePath}?q=${encodeURIComponent(q)}` : basePath, {
        scroll: false,
      });
    }, 280);
    return () => clearTimeout(t);
  }, [value, basePath, router]);

  return (
    <div className={`group relative ${className}`}>
      <SearchIcon
        size={17}
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted transition-colors group-focus-within:text-accent"
      />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full rounded-full border border-line bg-surface py-2.5 pr-10 pl-10.5 text-ui outline-none transition-colors placeholder:text-faint focus:border-accent-line focus:bg-canvas"
      />
      {value ? (
        <button
          type="button"
          onClick={() => setValue("")}
          aria-label="Clear filter"
          className="absolute top-1/2 right-2.5 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <CloseIcon size={15} />
        </button>
      ) : null}
    </div>
  );
}
