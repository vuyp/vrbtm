import Link from "next/link";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getTagPosts, getTopic } from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { Feed } from "@/components/Feed";
import { Sparkline } from "@/components/Sparkline";
import { TopicFollowButton } from "@/components/TopicFollowButton";
import { formatCount } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tag: string }>;
}): Promise<Metadata> {
  const { tag } = await params;
  const name = decodeURIComponent(tag);
  return {
    title: `#${name}`,
    description: `Posts tagged #${name} on Verbatim.`,
  };
}

export default async function TagPage({
  params,
  searchParams,
}: {
  params: Promise<{ tag: string }>;
  searchParams: Promise<{ sort?: string }>;
}) {
  const viewer = await currentUser();
  const { tag } = await params;
  const { sort: rawSort } = await searchParams;
  const sort = rawSort === "top" ? "top" : "latest";
  const name = decodeURIComponent(tag).replace(/^#/, "");

  const topic = getTopic(name, viewer?.id ?? "");
  const { posts, hasMore } = getTagPosts(name, viewer?.id ?? "", undefined, 0, sort);

  const thisWeek = (topic.spark ?? []).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHeader title={`#${name}`} subtitle="Topic" back />

      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-4 py-4 sm:px-5">
        <div className="min-w-0">
          <p className="text-ui text-muted">
            <b className="tabular font-semibold text-ink">{formatCount(topic.posts)}</b>{" "}
            {topic.posts === 1 ? "post" : "posts"} from{" "}
            <b className="tabular font-semibold text-ink">{formatCount(topic.authors)}</b>{" "}
            {topic.authors === 1 ? "voice" : "voices"}
          </p>
          <p className="mt-0.5 text-meta text-faint">
            {thisWeek > 0
              ? `${formatCount(thisWeek)} in the last seven days`
              : "Quiet this week"}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {(topic.spark ?? []).some((n) => n > 0) ? (
            <Sparkline values={topic.spark ?? []} width={72} height={26} />
          ) : null}
          <TopicFollowButton
            tag={name}
            following={!!topic.followed}
            signedIn={!!viewer}
          />
        </div>
      </header>

      <nav
        aria-label="Sort posts"
        className="flex items-center gap-1 border-b border-line px-4 py-2 sm:px-5"
      >
        {(["latest", "top"] as const).map((s) => (
          <Link
            key={s}
            href={`/tag/${encodeURIComponent(name)}?sort=${s}`}
            scroll={false}
            aria-current={s === sort ? "true" : undefined}
            className={`rounded-full px-2.5 py-1 text-meta font-medium transition-colors ${
              s === sort
                ? "bg-accent-soft text-accent"
                : "text-muted hover:bg-surface-2 hover:text-ink"
            }`}
          >
            {s === "latest" ? "Newest" : "Most engaged"}
          </Link>
        ))}
      </nav>

      <Feed
        key={sort}
        initial={posts}
        hasMore={hasMore}
        source={`tag:${sort}:${name}`}
        viewerHandle={viewer?.handle ?? null}
        empty={{
          title: `Nothing tagged #${name} yet`,
          body: "Use the tag in a post and you’ll start this topic off.",
        }}
      />
    </>
  );
}
