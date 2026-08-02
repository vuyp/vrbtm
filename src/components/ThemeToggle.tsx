"use client";

import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "./Icons";

type Theme = "light" | "dark";

const CHANGED = "verbatim:theme";

/**
 * Theme state lives on `<html data-theme>`, not in React — the bootstrap script
 * sets it before first paint. Every hook instance subscribes to one event so
 * the sidebar switch, the settings row and the command palette can't disagree
 * about which theme is on.
 */
export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setThemeState] = useState<Theme>("dark");

  useEffect(() => {
    const read = () => {
      const current = document.documentElement.dataset.theme as Theme | undefined;
      if (current) setThemeState(current);
    };
    read();
    window.addEventListener(CHANGED, read);
    return () => window.removeEventListener(CHANGED, read);
  }, []);

  const setTheme = (next: Theme) => {
    document.documentElement.dataset.theme = next;
    setThemeState(next);
    try {
      localStorage.setItem("verbatim-theme", next);
    } catch {
      /* storage may be unavailable — the toggle still works for this session */
    }
    window.dispatchEvent(new Event(CHANGED));
  };

  return [theme, setTheme];
}

/**
 * One icon button showing the theme you would switch to. The two-state sliding
 * switch it replaces spent 58px explaining a binary that a single glyph states.
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useTheme();
  const dark = theme === "dark";

  return (
    <button
      type="button"
      aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
      title={`Switch to ${dark ? "light" : "dark"} mode`}
      onClick={() => setTheme(dark ? "light" : "dark")}
      className={`grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink ${className}`}
    >
      {dark ? <SunIcon size={18} /> : <MoonIcon size={18} />}
    </button>
  );
}

/**
 * The explicit form, for Settings — a preference page should show which option
 * is selected rather than making you infer it from an icon.
 */
export function ThemeChoice() {
  const [theme, setTheme] = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="flex shrink-0 gap-0.5 rounded-full border border-line p-0.5"
    >
      {(["light", "dark"] as const).map((option) => {
        const active = theme === option;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(option)}
            className={`flex h-7 items-center gap-1.5 rounded-full px-3 text-caption font-medium transition-colors ${
              active ? "bg-ink text-canvas" : "text-muted hover:text-ink"
            }`}
          >
            {option === "light" ? <SunIcon size={14} /> : <MoonIcon size={14} />}
            {option === "light" ? "Light" : "Dark"}
          </button>
        );
      })}
    </div>
  );
}
