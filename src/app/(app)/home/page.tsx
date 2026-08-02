import Link from "next/link";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getFeed, type FeedMode } from "@/lib/queries";
import { Feed } from "@/components/Feed";
import { Composer } from "@/components/Composer";
import { PageHeader, Tabs } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Home" };
export const dynamic = "force-dynamic";

const TABS: { key: FeedMode; label: string }[] = [
  { key: "for-you", label: "For you" },
  { key: "following", label: "Following" },
  { key: "latest", label: "Latest" },
];

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const viewer = await currentUser();
  const { tab } = await searchParams;

  const requested = (TABS.find((t) => t.key === tab)?.key ?? "for-you") as FeedMode;
  const mode: FeedMode = requested === "following" && !viewer ? "for-you" : requested;

  const { posts, hasMore } = getFeed({ viewerId: viewer?.id ?? "", mode });

  const visibleTabs = viewer ? TABS : TABS.filter((t) => t.key !== "following");

  return (
    <>
      <PageHeader
        title="Home"
        subtitle={viewer ? undefined : "Reading as a guest"}
      >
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
          <Composer
            viewer={viewer}
            compact
            placeholder="What’s happening?"
          />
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
              className="btn btn-secondary btn-sm"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="btn btn-primary btn-sm"
            >
              Create account
            </Link>
          </div>
        </div>
      )}

      <Feed
        key={mode}
        initial={posts}
        hasMore={hasMore}
        source={`feed:${mode}`}
        viewerHandle={viewer?.handle ?? null}
        live={!!viewer}
        empty={
          mode === "following"
            ? {
                title: "Nothing from the people you follow",
                body: "Follow a few more accounts and their posts will land here as they publish.",
                action: (
                  <Link
                    href="/explore"
                    className="btn btn-primary"
                  >
                    Find people to follow
                  </Link>
                ),
              }
            : {
                title: "No posts yet",
                body: "Once people start posting, their words show up here.",
              }
        }
      />
    </>
  );
}
