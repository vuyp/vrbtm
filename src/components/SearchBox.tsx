"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SearchIcon } from "./Icons";

export function SearchBox({
  initial = "",
  placeholder = "Search Verbatim",
  className = "",
}: {
  initial?: string;
  placeholder?: string;
  className?: string;
}) {
  const [value, setValue] = useState(initial);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => setValue(initial), [initial]);

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = value.trim();
        if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
      }}
      className={`group relative ${className}`}
    >
      <SearchIcon
        size={18}
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted transition-colors group-focus-within:text-accent"
      />
      <input
        ref={input}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label="Search Verbatim"
        className="w-full rounded-full border border-line bg-surface py-2.5 pr-4 pl-10.5 text-[14.5px] outline-none transition-colors placeholder:text-faint focus:border-accent-line focus:bg-canvas"
      />
    </form>
  );
}
