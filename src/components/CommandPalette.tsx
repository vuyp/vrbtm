"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "./Modal";
import { Avatar } from "./Avatar";
import { useComposer } from "./ComposerProvider";
import { useTheme } from "./ThemeToggle";
import { quickSearchAction } from "@/lib/search-actions";
import { logOutAction } from "@/lib/actions";
import { formatCount } from "@/lib/format";
import type { Trend, User, UserCard } from "@/lib/types";
import {
  BellIcon,
  BookmarkIcon,
  CompassIcon,
  FeatherIcon,
  HomeIcon,
  LogoutIcon,
  MoonIcon,
  SearchIcon,
  SettingsIcon,
  SunIcon,
  TrendIcon,
  UserIcon,
} from "./Icons";

type Command = {
  id: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  keywords?: string;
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
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ users: UserCard[]; tags: Trend[] }>({
    users: [],
    tags: [],
  });
  const [cursor, setCursor] = useState(0);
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
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      const r = await quickSearchAction(q);
      if (!cancelled) setResults(r);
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
      { id: "home", label: "Home", icon: <HomeIcon size={18} />, run: () => go("/home") },
      {
        id: "explore",
        label: "Explore",
        keywords: "trending discover",
        icon: <CompassIcon size={18} />,
        run: () => go("/explore"),
      },
    ];
    if (viewer) {
      base.push(
        {
          id: "compose",
          label: "New post",
          hint: "N",
          keywords: "write compose tweet",
          icon: <FeatherIcon size={18} />,
          run: () => {
            onClose();
            composer.open();
          },
        },
        {
          id: "notifications",
          label: "Notifications",
          icon: <BellIcon size={18} />,
          run: () => go("/notifications"),
        },
        {
          id: "bookmarks",
          label: "Bookmarks",
          keywords: "saved",
          icon: <BookmarkIcon size={18} />,
          run: () => go("/bookmarks"),
        },
        {
          id: "profile",
          label: "Your profile",
          icon: <UserIcon size={18} />,
          run: () => go(`/${viewer.handle}`),
        },
        {
          id: "settings",
          label: "Settings",
          keywords: "account edit profile",
          icon: <SettingsIcon size={18} />,
          run: () => go("/settings"),
        },
      );
    }
    base.push({
      id: "theme",
      label: theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
      keywords: "theme appearance dark light",
      icon: theme === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />,
      run: () => {
        setTheme(theme === "dark" ? "light" : "dark");
        onClose();
      },
    });
    if (viewer) {
      base.push({
        id: "logout",
        label: "Log out",
        keywords: "sign out",
        icon: <LogoutIcon size={18} />,
        run: () => {
          onClose();
          logOutAction();
        },
      });
    }
    return base;
  }, [viewer, theme, composer, setTheme, onClose, router]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = query.trim().toLowerCase();
  const filteredCommands = q
    ? commands.filter(
        (c) =>
          c.label.toLowerCase().includes(q) || (c.keywords ?? "").includes(q),
      )
    : commands;

  const flat: Command[] = [
    ...filteredCommands,
    ...results.users.map<Command>((u) => ({
      id: `u-${u.id}`,
      label: u.name,
      hint: `@${u.handle}`,
      icon: <Avatar handle={u.handle} name={u.name} size={22} link={false} />,
      run: () => go(`/${u.handle}`),
    })),
    ...results.tags.map<Command>((t) => ({
      id: `t-${t.tag}`,
      label: `#${t.tag}`,
      hint: `${formatCount(t.posts)} posts`,
      icon: <TrendIcon size={18} />,
      run: () => go(`/tag/${encodeURIComponent(t.tag)}`),
    })),
  ];

  if (q) {
    flat.push({
      id: "search-all",
      label: `Search for “${query.trim()}”`,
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
          className="w-full bg-transparent text-[16px] outline-none placeholder:text-faint"
        />
        <kbd className="hidden shrink-0 rounded border border-line bg-surface-2 px-1.5 py-0.5 text-[11px] text-muted sm:block">
          Esc
        </kbd>
      </div>

      <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-1.5">
        {flat.length === 0 ? (
          <p className="px-3 py-8 text-center text-[14px] text-muted">
            Nothing matches that yet.
          </p>
        ) : (
          flat.map((c, i) => (
            <button
              key={c.id}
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
              <span className="min-w-0 flex-1 truncate text-[14.5px]">{c.label}</span>
              {c.hint ? (
                <span className="shrink-0 text-[13px] text-faint">{c.hint}</span>
              ) : null}
            </button>
          ))
        )}
      </div>
    </Modal>
  );
}
