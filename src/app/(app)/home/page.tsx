import Link from "next/link";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getFeed, getFollowedTopics, type FeedMode } from "@/lib/queries";
import { Feed } from "@/components/Feed";
import { Composer } from "@/components/Composer";
import { PageHeader, Tabs } from "@/components/PageHeader";
import { HashIcon } from "@/components/Icons";

export const metadata: Metadata = { title: "Home" };
export const dynamic = "force-dynamic";

const TABS: { key: FeedMode; label: string; signedInOnly?: boolean }[] = [
  { key: "for-you", label: "For you" },
  { key: "following", label: "Following", signedInOnly: true },
  { key: "topics", label: "Topics", signedInOnly: true },
  { key: "latest", label: "Latest" },
];

const EMPTY: Record<FeedMode, { title: string; body: string; cta?: string }> = {
  "for-you": {
    title: "Nothing here yet",
    body: "Be the first to say something worth quoting.",
  },
  following: {
    title: "Your following feed is quiet",
    body: "Follow a few more people and their posts will land here the moment they publish.",
    cta: "Find people to follow",
  },
  topics: {
    title: "You aren’t following any topics yet",
    body: "Follow a topic and everything written under it arrives here, whoever wrote it.",
    cta: "Browse topics",
  },
  latest: {
    title: "Nothing here yet",
    body: "Be the first to say something worth quoting.",
  },
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const viewer = await currentUser();
  const { tab } = await searchParams;

  const requested = (TABS.find((t) => t.key === tab)?.key ?? "for-you") as FeedMode;
  const visibleTabs = TABS.filter((t) => !t.signedInOnly || viewer);
  const mode: FeedMode = visibleTabs.some((t) => t.key === requested)
    ? requested
    : "for-you";

  const { posts, hasMore } = getFeed({ viewerId: viewer?.id ?? "", mode });
  const topics = mode === "topics" ? getFollowedTopics(viewer?.id ?? "", 10) : [];
  const empty = EMPTY[mode];

  return (
    <>
      <PageHeader title="Home" subtitle={viewer ? undefined : "Reading as a guest"}>
        <Tabs
          current={`/home?tab=${mode}`}
          items={visibleTabs.map((t) => ({
            href: `/home?tab=${t.key}`,
            label: t.label,
          }))}
        />
      </PageHeader>

      {viewer ? (
        <div className="border-b border-line px-4 py-3 sm:px-5">
          <Composer viewer={viewer} compact placeholder="What deserves saying?" />
        </div>
      ) : (
        <div className="flex flex-col gap-3 border-b border-line bg-surface/50 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lede font-semibold tracking-[-0.014em]">
              Join the conversation
            </h2>
            <p className="text-ui text-muted">
              Create an account to post, reply and follow the people you trust.
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link
              href="/login"
              className="rounded-full border border-line-strong px-4 py-2 text-ui font-semibold transition hover:bg-surface-2"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-full bg-accent px-4 py-2 text-ui font-semibold text-on-accent transition hover:brightness-110"
            >
              Create account
            </Link>
          </div>
        </div>
      )}

      {/* The Topics feed says whose topics it is — otherwise it's a mystery mix. */}
      {mode === "topics" && topics.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-4 py-2.5 sm:px-5">
          <HashIcon size={14} className="mr-0.5 shrink-0 text-faint" />
          {topics.map((t) => (
            <Link
              key={t.tag}
              href={`/tag/${encodeURIComponent(t.tag)}`}
              className="rounded-full border border-line px-2.5 py-1 text-meta font-medium text-muted transition-colors hover:border-accent-line hover:text-accent"
            >
              #{t.tag}
            </Link>
          ))}
        </div>
      ) : null}

      <Feed
        key={mode}
        initial={posts}
        hasMore={hasMore}
        source={`feed:${mode}`}
        viewerHandle={viewer?.handle ?? null}
        live={!!viewer}
        empty={{
          title: empty.title,
          body: empty.body,
          action: empty.cta ? (
            <Link
              href="/explore"
              className="rounded-full bg-accent px-5 py-2.5 text-ui font-semibold text-on-accent transition hover:brightness-110"
            >
              {empty.cta}
            </Link>
          ) : undefined,
        }}
      />
    </>
  );
}
