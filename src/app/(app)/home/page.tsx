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
            placeholder="What deserves saying?"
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
                title: "Your following feed is quiet",
                body: "Follow a few more people and their posts will land here the moment they publish.",
                action: (
                  <Link
                    href="/explore"
                    className="rounded-full bg-accent px-5 py-2.5 text-ui font-semibold text-on-accent transition hover:brightness-110"
                  >
                    Find people to follow
                  </Link>
                ),
              }
            : {
                title: "Nothing here yet",
                body: "Be the first to say something worth quoting.",
              }
        }
      />
    </>
  );
}
