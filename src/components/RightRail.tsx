"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SearchBox } from "./SearchBox";
import { UserRow } from "./UserRow";
import { useShortcutsHelp } from "./Shortcuts";
import { formatCount } from "@/lib/format";
import type { Trend, UserCard } from "@/lib/types";

function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <section className="card overflow-hidden">
      <h2 className="px-4 pt-3.5 pb-2 text-ui font-semibold tracking-[-0.01em]">
        {title}
      </h2>
      {children}
      {action ? (
        <Link
          href={action.href}
          className="block border-t border-line px-4 py-2.5 text-ui font-medium text-accent transition-colors hover:bg-surface-2"
        >
          {action.label}
        </Link>
      ) : null}
    </section>
  );
}

export function RightRail({
  trends,
  suggestions,
  signedIn,
  query,
}: {
  trends: Trend[];
  suggestions: UserCard[];
  signedIn: boolean;
  query?: string;
}) {
  const pathname = usePathname();
  const help = useShortcutsHelp();

  // Explore *is* the trends surface and Search *is* the search field. Repeating
  // either one beside itself is noise; the rest of the rail still earns its
  // column, so the layout never collapses into dead space.
  const onExplore = pathname === "/explore" || pathname.startsWith("/explore/");
  const onSearch = pathname === "/search" || pathname.startsWith("/search/");

  return (
    <div className="flex flex-col gap-3 py-3">
      {onSearch ? null : (
        <div className="sticky top-0 z-20 -mt-3 bg-canvas pt-3 pb-1">
          <SearchBox initial={query} />
        </div>
      )}

      {trends.length > 0 && !onExplore ? (
        <Panel title="Trending" action={{ href: "/explore", label: "See all topics" }}>
          <ol>
            {trends.map((t) => (
              <li key={t.tag}>
                <Link
                  href={`/tag/${encodeURIComponent(t.tag)}`}
                  className="block px-4 py-2 transition-colors hover:bg-surface-2"
                >
                  <span className="block truncate text-ui font-semibold tracking-[-0.008em]">
                    #{t.tag}
                  </span>
                  <span className="text-meta text-muted">
                    {formatCount(t.posts)} {t.posts === 1 ? "post" : "posts"}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </Panel>
      ) : null}

      {suggestions.length > 0 ? (
        <Panel title="Who to follow">
          <ul>
            {suggestions.map((u) => (
              <li key={u.id}>
                <UserRow user={u} signedIn={signedIn} showBio={false} className="px-4!" />
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      <footer className="px-2 pb-8 text-meta text-faint">
        <nav className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Link href="/about" className="hover:text-muted hover:underline">
            About
          </Link>
          <Link href="/explore" className="hover:text-muted hover:underline">
            Explore
          </Link>
          <button
            type="button"
            onClick={() => help.open()}
            className="hover:text-muted hover:underline"
          >
            Shortcuts
          </button>
        </nav>
        <p className="mt-2.5">© {new Date().getFullYear()} Verbatim</p>
      </footer>
    </div>
  );
}
