"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";
import { Avatar } from "./Avatar";
import { Menu, MenuItem } from "./Menu";
import { ThemeToggle } from "./ThemeToggle";
import { useComposer } from "./ComposerProvider";
import { useShortcutsHelp } from "./Shortcuts";
import { logOutAction } from "@/lib/actions";
import type { User } from "@/lib/types";
import {
  BellIcon,
  BookmarkIcon,
  CompassIcon,
  FeatherIcon,
  HomeIcon,
  KeyboardIcon,
  LogoutIcon,
  MoreIcon,
  SettingsIcon,
  UserIcon,
} from "./Icons";

export type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
  badge?: number;
};

export function navItems(viewer: User | null, unread: number): NavItem[] {
  const items: NavItem[] = [
    { href: "/home", label: "Home", icon: HomeIcon },
    { href: "/explore", label: "Explore", icon: CompassIcon },
  ];
  if (viewer) {
    items.push(
      { href: "/notifications", label: "Notifications", icon: BellIcon, badge: unread },
      { href: "/bookmarks", label: "Bookmarks", icon: BookmarkIcon },
      { href: `/${viewer.handle}`, label: "Profile", icon: UserIcon },
      { href: "/settings", label: "Settings", icon: SettingsIcon },
    );
  }
  return items;
}

export function isActive(pathname: string, href: string): boolean {
  if (href === "/home") return pathname === "/home";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({
  viewer,
  unread,
}: {
  viewer: User | null;
  unread: number;
}) {
  const pathname = usePathname();
  const composer = useComposer();
  const help = useShortcutsHelp();
  const items = navItems(viewer, unread);

  return (
    <div className="flex h-dvh flex-col gap-1 py-3 xl:pr-4">
      <div className="mb-1 px-2 xl:px-3">
        <Logo size={34} showText={false} className="xl:hidden" />
        <Logo size={32} className="hidden xl:inline-flex" />
      </div>

      <nav className="flex flex-col gap-0.5">
        {items.map(({ href, label, icon: Icon, badge }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`group relative flex items-center gap-3.5 rounded-full px-3 py-2.5 text-[16.5px] transition-colors xl:pr-6 ${
                active
                  ? "font-semibold text-ink"
                  : "text-muted hover:bg-surface-2 hover:text-ink"
              }`}
            >
              <span className="relative grid size-7 shrink-0 place-items-center">
                <Icon size={24} />
                {badge ? (
                  <span className="tabular absolute -top-1 -right-1.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-accent px-1 text-[10.5px] font-bold text-on-accent ring-2 ring-canvas">
                    {badge > 99 ? "99+" : badge}
                  </span>
                ) : null}
              </span>
              <span className="hidden xl:inline">{label}</span>
              {active ? (
                <span
                  aria-hidden
                  className="absolute inset-y-1 -left-2 w-[3px] rounded-full bg-accent"
                />
              ) : null}
            </Link>
          );
        })}
      </nav>

      {viewer ? (
        <button
          type="button"
          onClick={() => composer.open()}
          className="mt-4 flex items-center justify-center gap-2 rounded-full bg-accent py-3 text-[15.5px] font-semibold text-on-accent transition hover:brightness-110 active:scale-[.98] xl:w-full"
        >
          <FeatherIcon size={20} className="xl:hidden" />
          <span className="hidden xl:inline">Post</span>
        </button>
      ) : (
        <Link
          href="/signup"
          className="mt-4 flex items-center justify-center gap-2 rounded-full bg-accent py-3 text-[15.5px] font-semibold text-on-accent transition hover:brightness-110"
        >
          <FeatherIcon size={20} className="xl:hidden" />
          <span className="hidden xl:inline">Join Verbatim</span>
        </Link>
      )}

      <div className="mt-auto">
        {viewer ? (
          <Menu
            align="start"
            className="w-full"
            trigger={({ toggle }) => (
              <button
                type="button"
                onClick={toggle}
                className="flex w-full items-center gap-2.5 rounded-full p-2 text-left transition-colors hover:bg-surface-2"
              >
                <Avatar handle={viewer.handle} name={viewer.name} size={38} link={false} />
                <span className="hidden min-w-0 flex-1 xl:block">
                  <span className="block truncate text-[14.5px] font-semibold">
                    {viewer.name}
                  </span>
                  <span className="block truncate text-[13.5px] text-muted">
                    @{viewer.handle}
                  </span>
                </span>
                <MoreIcon size={18} className="hidden shrink-0 text-muted xl:block" />
              </button>
            )}
          >
            {(close) => (
              <>
                <div className="flex items-center justify-between gap-3 px-3 py-2">
                  <span className="text-[13.5px] font-medium text-muted">Appearance</span>
                  <ThemeToggle />
                </div>
                <div className="my-1 h-px bg-line" />
                <MenuItem
                  icon={<KeyboardIcon />}
                  onClick={() => {
                    close();
                    help.open();
                  }}
                >
                  Keyboard shortcuts
                </MenuItem>
                <MenuItem
                  icon={<LogoutIcon />}
                  tone="danger"
                  onClick={() => {
                    close();
                    logOutAction();
                  }}
                >
                  Log out @{viewer.handle}
                </MenuItem>
              </>
            )}
          </Menu>
        ) : (
          <div className="flex flex-col items-center gap-2 pb-1 xl:items-stretch">
            <ThemeToggle className="xl:self-center" />
            <Link
              href="/login"
              className="hidden rounded-full border border-line py-2.5 text-center text-[14.5px] font-semibold transition hover:bg-surface-2 xl:block"
            >
              Sign in
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
