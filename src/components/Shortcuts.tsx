"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { Modal } from "./Modal";
import { CommandPalette } from "./CommandPalette";
import { useComposer } from "./ComposerProvider";
import { useTheme } from "./ThemeToggle";
import type { User } from "@/lib/types";

type ShortcutsApi = { open: () => void; openPalette: () => void };

const ShortcutsContext = createContext<ShortcutsApi>({
  open: () => {},
  openPalette: () => {},
});

export const useShortcutsHelp = () => useContext(ShortcutsContext);

const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ["⌘", "K"], label: "Open the command palette" },
  { keys: ["N"], label: "Write a new post" },
  { keys: ["/"], label: "Search" },
  { keys: ["G", "H"], label: "Go home" },
  { keys: ["G", "E"], label: "Go to explore" },
  { keys: ["G", "N"], label: "Go to notifications" },
  { keys: ["G", "B"], label: "Go to bookmarks" },
  { keys: ["G", "P"], label: "Go to your profile" },
  { keys: ["T"], label: "Toggle light and dark" },
  { keys: ["?"], label: "Show this list" },
  { keys: ["Esc"], label: "Close anything open" },
];

function typingInField(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable
  );
}

/**
 * Global keyboard layer. Sequence keys (`g` then `h`) are handled with a short
 * expiring prefix rather than a state machine — it stays predictable and never
 * traps a keystroke that was meant for the page.
 */
export function ShortcutsProvider({
  viewer,
  children,
}: {
  viewer: User | null;
  children: ReactNode;
}) {
  const router = useRouter();
  const composer = useComposer();
  const [, setTheme] = useTheme();
  const [helpOpen, setHelpOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const api = useMemo<ShortcutsApi>(
    () => ({ open: () => setHelpOpen(true), openPalette: () => setPaletteOpen(true) }),
    [],
  );

  const closeAll = useCallback(() => {
    setHelpOpen(false);
    setPaletteOpen(false);
  }, []);

  useEffect(() => {
    let prefix: string | null = null;
    let prefixTimer: ReturnType<typeof setTimeout> | null = null;

    const clearPrefix = () => {
      prefix = null;
      if (prefixTimer) clearTimeout(prefixTimer);
    };

    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;

      if (meta && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setHelpOpen(false);
        setPaletteOpen((v) => !v);
        return;
      }
      if (meta || e.altKey || typingInField(e.target)) return;

      if (prefix === "g") {
        const routes: Record<string, string> = {
          h: "/home",
          e: "/explore",
          n: "/notifications",
          b: "/bookmarks",
          p: viewer ? `/${viewer.handle}` : "/login",
          s: "/settings",
        };
        const href = routes[e.key.toLowerCase()];
        clearPrefix();
        if (href) {
          e.preventDefault();
          router.push(href);
        }
        return;
      }

      switch (e.key) {
        case "g":
          prefix = "g";
          prefixTimer = setTimeout(clearPrefix, 1200);
          return;
        case "?":
          e.preventDefault();
          setPaletteOpen(false);
          setHelpOpen(true);
          return;
        case "n":
        case "c":
          e.preventDefault();
          composer.open();
          return;
        case "/":
          e.preventDefault();
          setPaletteOpen(true);
          return;
        case "t":
          e.preventDefault();
          setTheme(
            (document.documentElement.dataset.theme === "dark" ? "light" : "dark"),
          );
          return;
        case "Escape":
          closeAll();
          return;
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (prefixTimer) clearTimeout(prefixTimer);
    };
  }, [router, composer, setTheme, closeAll, viewer]);

  return (
    <ShortcutsContext.Provider value={api}>
      {children}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        viewer={viewer}
      />

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Keyboard shortcuts"
        width="max-w-[30rem]"
        align="center"
      >
        <ul className="max-h-[60vh] overflow-y-auto p-2">
          {SHORTCUTS.map((s) => (
            <li
              key={s.label}
              className="flex items-center justify-between gap-4 rounded-[10px] px-3 py-2.5 text-[14.5px] hover:bg-surface-2"
            >
              <span className="text-muted">{s.label}</span>
              <span className="flex shrink-0 gap-1">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="grid h-6 min-w-6 place-items-center rounded-[6px] border border-line bg-surface-2 px-1.5 text-[12px] font-medium text-ink"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </Modal>
    </ShortcutsContext.Provider>
  );
}
