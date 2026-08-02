"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "./Modal";
import { Avatar } from "./Avatar";
import { useComposer } from "./ComposerProvider";
import { useTheme } from "./ThemeToggle";
import { usePreferences } from "./Preferences";
import { quickSearchAction } from "@/lib/search-actions";
import { logOutAction } from "@/lib/actions";
import { formatCount } from "@/lib/format";
import type { Trend, User, UserCard } from "@/lib/types";
import {
  BellIcon,
  BookmarkIcon,
  CompassIcon,
  FeatherIcon,
  HashIcon,
  HomeIcon,
  LogoutIcon,
  MoonIcon,
  PollIcon,
  SearchIcon,
  SettingsIcon,
  SlidersIcon,
  SunIcon,
  ThreadIcon,
  TypeIcon,
  UserIcon,
} from "./Icons";

type Command = {
  id: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  keywords?: string;
  /** The heading this row sits under. */
  group: string;
  run: () => void;
};

export function CommandPalette({
  open,
  onClose,
  viewer,
}: {
  open: boolean;
  onClose: () => void;
  viewer: User | null;
}) {
  const router = useRouter();
  const composer = useComposer();
  const [theme, setTheme] = useTheme();
  const { prefs, set } = usePreferences();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ users: UserCard[]; tags: Trend[] }>({
    users: [],
    tags: [],
  });
  const [cursor, setCursor] = useState(0);
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults({ users: [], tags: [] });
      setCursor(0);
    }
  }, [open]);

  // Debounced type-ahead against the server.
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults({ users: [], tags: [] });
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      const r = await quickSearchAction(q);
      if (!cancelled) {
        setResults(r);
        setLoading(false);
      }
    }, 130);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  const commands = useMemo<Command[]>(() => {
    const base: Command[] = [
      {
        id: "home",
        label: "Home",
        group: "Go",
        icon: <HomeIcon size={18} />,
        run: () => go("/home"),
      },
      {
        id: "explore",
        label: "Explore",
        group: "Go",
        keywords: "trending discover topics",
        icon: <CompassIcon size={18} />,
        run: () => go("/explore"),
      },
    ];

    if (viewer) {
      base.push(
        {
          id: "topics",
          label: "Your topics feed",
          group: "Go",
          keywords: "tags hashtags following",
          icon: <HashIcon size={18} />,
          run: () => go("/home?tab=topics"),
        },
        {
          id: "notifications",
          label: "Notifications",
          group: "Go",
          icon: <BellIcon size={18} />,
          run: () => go("/notifications"),
        },
        {
          id: "bookmarks",
          label: "Bookmarks",
          group: "Go",
          keywords: "saved",
          icon: <BookmarkIcon size={18} />,
          run: () => go("/bookmarks"),
        },
        {
          id: "profile",
          label: "Your profile",
          group: "Go",
          icon: <UserIcon size={18} />,
          run: () => go(`/${viewer.handle}`),
        },
        {
          id: "compose",
          label: "New post",
          hint: "N",
          group: "Write",
          keywords: "write compose",
          icon: <FeatherIcon size={18} />,
          run: () => {
            onClose();
            composer.open();
          },
        },
        {
          id: "poll",
          label: "New post with a poll",
          group: "Write",
          keywords: "vote survey ask question",
          icon: <PollIcon size={18} />,
          run: () => {
            onClose();
            composer.open();
          },
        },
        {
          id: "thread",
          label: "Start a thread",
          group: "Write",
          keywords: "series parts long",
          icon: <ThreadIcon size={18} />,
          run: () => {
            onClose();
            composer.open();
          },
        },
      );
    }

    base.push(
      {
        id: "theme",
        label: theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
        hint: "T",
        group: "Appearance",
        keywords: "theme dark light contrast",
        icon: theme === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />,
        run: () => {
          setTheme(theme === "dark" ? "light" : "dark");
          onClose();
        },
      },
      {
        id: "density",
        label:
          prefs.density === "comfortable"
            ? "Use a compact feed"
            : "Use a comfortable feed",
        group: "Appearance",
        keywords: "density spacing compact",
        icon: <SlidersIcon size={18} />,
        run: () => {
          set("density", prefs.density === "comfortable" ? "compact" : "comfortable");
          onClose();
        },
      },
      {
        id: "face",
        label: prefs.face === "sans" ? "Read posts in serif" : "Read posts in sans",
        group: "Appearance",
        keywords: "font typeface serif reading",
        icon: <TypeIcon size={18} />,
        run: () => {
          set("face", prefs.face === "sans" ? "serif" : "sans");
          onClose();
        },
      },
      {
        id: "settings",
        label: "Reading settings",
        group: "Appearance",
        keywords: "preferences accent size motion",
        icon: <SettingsIcon size={18} />,
        run: () => go("/settings?tab=reading"),
      },
    );

    if (viewer) {
      base.push({
        id: "logout",
        label: "Log out",
        group: "Account",
        keywords: "sign out",
        icon: <LogoutIcon size={18} />,
        run: () => {
          onClose();
          logOutAction();
        },
      });
    }
    return base;
  }, [viewer, theme, prefs, composer, setTheme, set, onClose, router]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = query.trim().toLowerCase();
  const filteredCommands = q
    ? commands.filter(
        (c) => c.label.toLowerCase().includes(q) || (c.keywords ?? "").includes(q),
      )
    : commands;

  const flat: Command[] = [
    ...filteredCommands,
    ...results.users.map<Command>((u) => ({
      id: `u-${u.id}`,
      label: u.name,
      hint: `@${u.handle}`,
      group: "People",
      icon: <Avatar handle={u.handle} name={u.name} size={22} link={false} />,
      run: () => go(`/${u.handle}`),
    })),
    ...results.tags.map<Command>((t) => ({
      id: `t-${t.tag}`,
      label: `#${t.tag}`,
      hint: `${formatCount(t.posts)} posts`,
      group: "Topics",
      icon: <HashIcon size={18} />,
      run: () => go(`/tag/${encodeURIComponent(t.tag)}`),
    })),
  ];

  if (q) {
    flat.push({
      id: "search-all",
      label: `Search for “${query.trim()}”`,
      group: "Search",
      icon: <SearchIcon size={18} />,
      run: () => go(`/search?q=${encodeURIComponent(query.trim())}`),
    });
  }

  useEffect(() => setCursor(0), [query]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor((c) => (c + 1) % Math.max(flat.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => (c - 1 + flat.length) % Math.max(flat.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      flat[cursor]?.run();
    }
  }

  useEffect(() => {
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [cursor]);

  return (
    <Modal open={open} onClose={onClose} width="max-w-[34rem]" align="top">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <SearchIcon size={19} className="shrink-0 text-muted" />
        {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search people, topics, or jump anywhere…"
          aria-label="Command palette"
          className="w-full bg-transparent text-lede outline-none placeholder:text-faint"
        />
        {loading ? (
          <span
            aria-hidden
            className="size-3.5 shrink-0 animate-spin rounded-full border-2 border-line border-t-accent"
          />
        ) : null}
        <kbd className="hidden shrink-0 rounded border border-line bg-surface-2 px-1.5 py-0.5 text-micro text-muted sm:block">
          Esc
        </kbd>
      </div>

      <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-1.5">
        {flat.length === 0 ? (
          <p className="px-3 py-8 text-center text-ui text-muted">
            Nothing matches that yet.
          </p>
        ) : (
          flat.map((c, i) => (
            <div key={c.id}>
              {/* A heading appears the moment the group changes, so the list
                  stays grouped without any grouping pass. */}
              {i === 0 || flat[i - 1].group !== c.group ? (
                <p className="px-3 pt-2.5 pb-1 text-micro font-semibold tracking-wide text-faint uppercase">
                  {c.group}
                </p>
              ) : null}
              <button
                type="button"
                data-active={i === cursor}
                onMouseEnter={() => setCursor(i)}
                onClick={c.run}
                className={`flex w-full items-center gap-3 rounded-[11px] px-3 py-2.5 text-left transition-colors ${
                  i === cursor ? "bg-surface-2" : ""
                }`}
              >
                <span className="grid size-6 shrink-0 place-items-center text-muted">
                  {c.icon}
                </span>
                <span className="min-w-0 flex-1 truncate text-ui">{c.label}</span>
                {c.hint ? (
                  <span className="shrink-0 text-meta text-faint">{c.hint}</span>
                ) : null}
              </button>
            </div>
          ))
        )}
      </div>

      <div className="flex items-center gap-4 border-t border-line px-4 py-2 text-micro text-faint">
        <span>
          <kbd className="font-sans">↑↓</kbd> move
        </span>
        <span>
          <kbd className="font-sans">↵</kbd> open
        </span>
        <span className="ml-auto">
          <kbd className="font-sans">?</kbd> all shortcuts
        </span>
      </div>
    </Modal>
  );
}
