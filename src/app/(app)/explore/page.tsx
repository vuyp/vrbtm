import Link from "next/link";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getFeed, getTrends } from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { SearchBox } from "@/components/SearchBox";
import { Feed } from "@/components/Feed";
import { formatCount } from "@/lib/format";

export const metadata: Metadata = {
  title: "Explore",
  description: "Trending topics and popular posts on Verbatim.",
};
export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const viewer = await currentUser();
  const viewerId = viewer?.id ?? "";
  const trends = getTrends(10);
  const { posts, hasMore } = getFeed({ viewerId, mode: "for-you" });

  return (
    <>
      <PageHeader title="Explore" />

      <div className="border-b border-line px-4 py-3 sm:px-5 lg:hidden">
        <SearchBox />
      </div>

      {trends.length > 0 ? (
        <section className="border-b border-line">
          <h2 className="px-4 pt-4 pb-2 text-ui font-semibold tracking-[-0.01em] sm:px-5">
            Trending topics
          </h2>
          <ol>
            {trends.map((t, i) => (
              <li key={t.tag}>
                <Link
                  href={`/tag/${encodeURIComponent(t.tag)}`}
                  className="flex items-baseline gap-3.5 px-4 py-2 transition-colors hover:bg-surface-hover sm:px-5"
                >
                  <span className="tabular w-5 shrink-0 text-caption text-faint">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-ui font-semibold tracking-[-0.008em]">
                      #{t.tag}
                    </span>
                    <span className="text-meta text-muted">
                      {formatCount(t.posts)} {t.posts === 1 ? "post" : "posts"} ·{" "}
                      {formatCount(t.authors)} {t.authors === 1 ? "person" : "people"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <h2 className="px-4 pt-4 pb-1 text-ui font-semibold tracking-[-0.01em] sm:px-5">
        Popular posts
      </h2>
      <Feed
        initial={posts}
        hasMore={hasMore}
        source="feed:for-you"
        viewerHandle={viewer?.handle ?? null}
        empty={{
          title: "Nothing is trending yet",
          body: "Popular posts and topics will appear here as people start writing.",
        }}
      />
    </>
  );
}
