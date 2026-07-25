import Link from "next/link";
import { SearchBox } from "./SearchBox";
import { UserRow } from "./UserRow";
import { formatCount } from "@/lib/format";
import type { Trend, UserCard } from "@/lib/types";
import { SparkIcon, TrendIcon } from "./Icons";

function Panel({
  title,
  action,
  children,
  icon,
}: {
  title: string;
  action?: { href: string; label: string };
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[18px] border border-line bg-surface/70">
      <header className="flex items-center gap-2 px-4 pt-3.5 pb-2.5">
        {icon ? <span className="text-accent">{icon}</span> : null}
        <h2 className="text-[15.5px] font-semibold tracking-[-0.012em]">{title}</h2>
      </header>
      {children}
      {action ? (
        <Link
          href={action.href}
          className="block border-t border-line px-4 py-2.5 text-[14px] text-accent transition-colors hover:bg-surface-2"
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
  return (
    <div className="flex flex-col gap-4 py-3">
      <div className="sticky top-0 z-20 -mt-3 bg-canvas pt-3 pb-1">
        <SearchBox initial={query} />
      </div>

      {trends.length > 0 ? (
        <Panel
          title="Trending topics"
          icon={<TrendIcon size={17} />}
          action={{ href: "/explore", label: "Explore more" }}
        >
          <ol>
            {trends.map((t, i) => (
              <li key={t.tag}>
                <Link
                  href={`/tag/${encodeURIComponent(t.tag)}`}
                  className="flex items-baseline gap-3 px-4 py-2 transition-colors hover:bg-surface-2"
                >
                  <span className="tabular w-4 shrink-0 text-[13px] text-faint">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-semibold">
                      #{t.tag}
                    </span>
                    <span className="text-[12.5px] text-muted">
                      {formatCount(t.posts)} {t.posts === 1 ? "post" : "posts"} ·{" "}
                      {formatCount(t.authors)} {t.authors === 1 ? "voice" : "voices"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </Panel>
      ) : null}

      {suggestions.length > 0 ? (
        <Panel title="Worth following" icon={<SparkIcon size={17} />}>
          <ul>
            {suggestions.map((u) => (
              <li key={u.id}>
                <UserRow user={u} signedIn={signedIn} showBio={false} className="px-4!" />
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      <footer className="px-2 pb-8 text-[12.5px] leading-relaxed text-faint">
        <nav className="flex flex-wrap gap-x-3 gap-y-1">
          <Link href="/explore" className="hover:text-muted hover:underline">
            Explore
          </Link>
          <Link href="/about" className="hover:text-muted hover:underline">
            About
          </Link>
          <Link href="/about#principles" className="hover:text-muted hover:underline">
            Principles
          </Link>
        </nav>
        <p className="mt-2">
          <span className="wordmark text-[14px]">Verbatim</span> — say it exactly.
        </p>
      </footer>
    </div>
  );
}
