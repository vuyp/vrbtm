import Link from "next/link";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getFeed, getSuggestions, getTrends } from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { SearchBox } from "@/components/SearchBox";
import { Feed } from "@/components/Feed";
import { UserRow } from "@/components/UserRow";
import { formatCount } from "@/lib/format";
import { SparkIcon, TrendIcon } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Explore",
  description: "What Verbatim is talking about right now.",
};
export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const viewer = await currentUser();
  const viewerId = viewer?.id ?? "";
  const trends = getTrends(9);
  const people = getSuggestions(viewerId, 5);
  const { posts, hasMore } = getFeed({ viewerId, mode: "for-you" });

  return (
    <>
      <PageHeader title="Explore" subtitle="What Verbatim is talking about" />

      <div className="border-b border-line px-4 py-3.5 sm:px-5 lg:hidden">
        <SearchBox />
      </div>

      {trends.length > 0 ? (
        <section className="border-b border-line px-4 py-5 sm:px-5">
          <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold tracking-[-0.012em]">
            <TrendIcon size={17} className="text-accent" />
            Trending topics
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {trends.map((t, i) => (
              <li key={t.tag}>
                <Link
                  href={`/tag/${encodeURIComponent(t.tag)}`}
                  className="group flex items-center gap-3 rounded-[14px] border border-line bg-surface/60 px-3.5 py-3 transition-all hover:-translate-y-px hover:border-accent-line hover:bg-surface-2"
                >
                  <span className="wordmark tabular w-6 shrink-0 text-[19px] text-faint transition-colors group-hover:text-accent">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-semibold tracking-[-0.01em]">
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
          </ul>
        </section>
      ) : null}

      {people.length > 0 ? (
        <section className="border-b border-line py-4">
          <h2 className="mb-1 flex items-center gap-2 px-4 text-[15px] font-semibold tracking-[-0.012em] sm:px-5">
            <SparkIcon size={17} className="text-accent" />
            Voices worth following
          </h2>
          <ul>
            {people.map((u) => (
              <li key={u.id}>
                <UserRow user={u} signedIn={!!viewer} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <h2 className="px-4 pt-5 pb-3 text-[15px] font-semibold tracking-[-0.012em] sm:px-5">
        Rising posts
      </h2>
      <Feed
        initial={posts}
        hasMore={hasMore}
        source="feed:for-you"
        viewerHandle={viewer?.handle ?? null}
        empty={{
          title: "Nothing is trending yet",
          body: "Once people start posting, the best of it shows up here.",
        }}
      />
    </>
  );
}
