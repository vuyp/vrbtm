"use client";

import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "./Icons";

type Theme = "light" | "dark";

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setThemeState] = useState<Theme>("dark");

  useEffect(() => {
    const current = document.documentElement.dataset.theme as Theme | undefined;
    if (current) setThemeState(current);
  }, []);

  const setTheme = (next: Theme) => {
    setThemeState(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("verbatim-theme", next);
    } catch {
      /* storage may be unavailable — the toggle still works for this session */
    }
  };

  return [theme, setTheme];
}

/** A sliding two-state switch — the icons stay put, the pill moves. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useTheme();
  const dark = theme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
      title={`Switch to ${dark ? "light" : "dark"} mode`}
      onClick={() => setTheme(dark ? "light" : "dark")}
      className={`relative grid h-8 w-[58px] shrink-0 grid-cols-2 items-center rounded-full border border-line bg-surface-2 p-0.5 transition-colors hover:border-line-strong ${className}`}
    >
      <span
        aria-hidden
        className="absolute top-0.5 bottom-0.5 left-0.5 w-[27px] rounded-full bg-accent shadow-sm transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]"
        style={{ transform: dark ? "translateX(26px)" : "translateX(0)" }}
      />
      <span
        className={`relative z-10 grid place-items-center transition-colors ${
          dark ? "text-muted" : "text-on-accent"
        }`}
      >
        <SunIcon size={15} />
      </span>
      <span
        className={`relative z-10 grid place-items-center transition-colors ${
          dark ? "text-on-accent" : "text-muted"
        }`}
      >
        <MoonIcon size={15} />
      </span>
    </button>
  );
}
