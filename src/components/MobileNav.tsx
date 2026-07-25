"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActive, navItems } from "./Sidebar";
import { useComposer } from "./ComposerProvider";
import { FeatherIcon } from "./Icons";
import type { User } from "@/lib/types";

/** Bottom navigation for small screens, plus a floating compose button. */
export function MobileNav({ viewer, unread }: { viewer: User | null; unread: number }) {
  const pathname = usePathname();
  const composer = useComposer();
  const items = navItems(viewer, unread).filter((i) => i.label !== "Settings");

  return (
    <>
      {viewer ? (
        <button
          type="button"
          onClick={() => composer.open()}
          aria-label="Write a new post"
          className="fixed right-5 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 grid size-14 place-items-center rounded-full bg-accent text-on-accent shadow-pop transition active:scale-95 lg:hidden"
        >
          <FeatherIcon size={23} />
        </button>
      ) : null}

      <nav className="glass fixed inset-x-0 bottom-0 z-50 border-t border-line pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="flex items-stretch justify-around">
          {items.map(({ href, label, icon: Icon, badge }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-label={label}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex h-14 flex-col items-center justify-center gap-0.5 transition-colors ${
                    active ? "text-accent" : "text-muted"
                  }`}
                >
                  <span className="relative">
                    <Icon size={23} />
                    {badge ? (
                      <span className="tabular absolute -top-1 -right-2 grid h-[16px] min-w-[16px] place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-on-accent">
                        {badge > 9 ? "9+" : badge}
                      </span>
                    ) : null}
                  </span>
                  {active ? (
                    <span
                      aria-hidden
                      className="absolute top-0 h-[2.5px] w-8 rounded-full bg-accent"
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
          {!viewer ? (
            <li className="flex-1">
              <Link
                href="/login"
                className="flex h-14 items-center justify-center text-[14px] font-semibold text-accent"
              >
                Sign in
              </Link>
            </li>
          ) : null}
        </ul>
      </nav>
    </>
  );
}
