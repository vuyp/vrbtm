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
import { formatCount } from "@/lib/format";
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
    <div className="flex h-dvh flex-col py-3 xl:pr-4">
      <div className="mb-3 px-2 xl:px-2.5">
        <Logo size={30} textClassName="hidden xl:inline" />
      </div>

      <nav className="flex flex-col gap-0.5">
        {items.map(({ href, label, icon: Icon, badge }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-full px-2.5 py-2 text-body transition-colors xl:pr-5 ${
                active
                  ? "bg-surface-2 font-semibold text-ink"
                  : "text-muted hover:bg-surface-2 hover:text-ink"
              }`}
            >
              <span className="relative grid size-6 shrink-0 place-items-center">
                <Icon size={22} />
                {badge ? (
                  <span
                    aria-hidden
                    className="tabular absolute -top-1.5 -right-2 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-micro font-semibold text-on-accent ring-2 ring-canvas"
                  >
                    {badge > 99 ? "99+" : badge}
                  </span>
                ) : null}
              </span>
              <span className="hidden xl:inline">{label}</span>
              {badge ? (
                <span className="sr-only">{formatCount(badge)} unread</span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      {viewer ? (
        <button
          type="button"
          onClick={() => composer.open()}
          className="btn btn-primary btn-lg mt-4 xl:w-full"
        >
          <FeatherIcon size={19} className="xl:hidden" />
          <span className="hidden xl:inline">Post</span>
        </button>
      ) : (
        <Link href="/signup" className="btn btn-primary btn-lg mt-4 xl:w-full">
          <FeatherIcon size={19} className="xl:hidden" />
          <span className="hidden xl:inline">Create account</span>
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
                className="flex w-full items-center gap-2.5 rounded-full p-1.5 text-left transition-colors hover:bg-surface-2"
              >
                <Avatar handle={viewer.handle} name={viewer.name} size={36} link={false} />
                <span className="hidden min-w-0 flex-1 xl:block">
                  <span className="block truncate text-ui font-semibold">
                    {viewer.name}
                  </span>
                  <span className="block truncate text-caption text-muted">
                    @{viewer.handle}
                  </span>
                </span>
                <MoreIcon size={17} className="hidden shrink-0 text-muted xl:block" />
              </button>
            )}
          >
            {(close) => (
              <>
                <div className="flex items-center justify-between gap-3 px-3 py-2">
                  <span className="text-caption font-medium text-muted">Appearance</span>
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
                  icon={<SettingsIcon />}
                  onClick={() => {
                    close();
                  }}
                  href="/settings"
                >
                  Settings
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
            <Link href="/login" className="btn btn-secondary hidden xl:flex">
              Sign in
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
