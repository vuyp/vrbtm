import Link from "next/link";
import { SearchBox } from "./SearchBox";
import { UserRow } from "./UserRow";
import { Sparkline } from "./Sparkline";
import { TopicFollowButton } from "./TopicFollowButton";
import { formatCount } from "@/lib/format";
import type { Trend, UserCard } from "@/lib/types";
import { HashIcon, SparkIcon, TrendIcon } from "./Icons";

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
        <h2 className="text-body font-semibold tracking-[-0.012em]">{title}</h2>
      </header>
      {children}
      {action ? (
        <Link
          href={action.href}
          className="block border-t border-line px-4 py-2.5 text-ui text-accent transition-colors hover:bg-surface-2"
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
  topics = [],
  signedIn,
  query,
}: {
  trends: Trend[];
  suggestions: UserCard[];
  topics?: Trend[];
  signedIn: boolean;
  query?: string;
}) {
  return (
    <div className="flex flex-col gap-4 py-3">
      <div className="sticky top-0 z-20 -mt-3 bg-canvas pt-3 pb-1">
        <SearchBox initial={query} />
      </div>

      {topics.length > 0 ? (
        <Panel
          title="Your topics"
          icon={<HashIcon size={17} />}
          action={{ href: "/home?tab=topics", label: "Open your topics feed" }}
        >
          <ul className="flex flex-wrap gap-1.5 px-4 pb-3">
            {topics.map((t) => (
              <li key={t.tag}>
                <Link
                  href={`/tag/${encodeURIComponent(t.tag)}`}
                  className="inline-block rounded-full border border-line px-2.5 py-1 text-meta font-medium text-muted transition-colors hover:border-accent-line hover:text-accent"
                >
                  #{t.tag}
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {trends.length > 0 ? (
        <Panel
          title="Trending topics"
          icon={<TrendIcon size={17} />}
          action={{ href: "/explore", label: "Explore more" }}
        >
          <ol>
            {trends.map((t, i) => (
              <li key={t.tag} className="group/trend">
                <div className="flex items-center gap-3 px-4 py-2 transition-colors hover:bg-surface-2">
                  <Link
                    href={`/tag/${encodeURIComponent(t.tag)}`}
                    className="flex min-w-0 flex-1 items-baseline gap-3"
                  >
                    <span className="tabular w-4 shrink-0 text-meta text-faint">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-ui font-semibold">
                        #{t.tag}
                      </span>
                      <span className="text-meta text-muted">
                        {formatCount(t.posts)} {t.posts === 1 ? "post" : "posts"} ·{" "}
                        {formatCount(t.authors)} {t.authors === 1 ? "voice" : "voices"}
                      </span>
                    </span>
                  </Link>
                  {/*
                    The sparkline gives way to the follow control on hover. They
                    share a slot, so a row never changes width under the cursor.
                  */}
                  {signedIn ? (
                    <>
                      <span className="group-hover/trend:hidden">
                        <Sparkline values={t.spark ?? []} width={48} height={20} />
                      </span>
                      <span className="hidden group-hover/trend:block">
                        <TopicFollowButton
                          tag={t.tag}
                          following={!!t.followed}
                          signedIn
                          size="sm"
                        />
                      </span>
                    </>
                  ) : (
                    <Sparkline values={t.spark ?? []} width={48} height={20} />
                  )}
                </div>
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

      <footer className="px-2 pb-8 text-meta leading-relaxed text-faint">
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
          <Link href="/settings?tab=reading" className="hover:text-muted hover:underline">
            Reading
          </Link>
        </nav>
        <p className="mt-2">
          <span className="wordmark text-ui">Verbatim</span> — say it exactly.
        </p>
      </footer>
    </div>
  );
}
