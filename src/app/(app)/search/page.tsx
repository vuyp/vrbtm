import Link from "next/link";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { searchPosts, searchTags, searchUsers } from "@/lib/queries";
import { PageHeader, Tabs } from "@/components/PageHeader";
import { SearchBox } from "@/components/SearchBox";
import { Feed } from "@/components/Feed";
import { UserRow } from "@/components/UserRow";
import { EmptyState } from "@/components/EmptyState";
import { SearchIcon } from "@/components/Icons";
import { formatCount } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}): Promise<Metadata> {
  const { q } = await searchParams;
  return { title: q ? `${q} — search` : "Search" };
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string }>;
}) {
  const viewer = await currentUser();
  const viewerId = viewer?.id ?? "";
  const { q = "", tab = "top" } = await searchParams;
  const query = q.trim();

  if (!query) {
    return (
      <>
        <PageHeader title="Search" />
        <div className="border-b border-line px-4 py-3.5 sm:px-5">
          <SearchBox />
        </div>
        <EmptyState
          icon={<SearchIcon size={20} />}
          title="Search Verbatim"
          body="Find people, posts and topics. Try a name, a phrase, or a #hashtag."
        />
      </>
    );
  }

  const isTagQuery = query.startsWith("#");
  const bare = query.replace(/^#/, "");

  const people = searchUsers(query, viewerId, tab === "people" ? 40 : 3);
  const tags = searchTags(bare, 6);
  const { posts, hasMore } = searchPosts(query, viewerId);

  const base = `/search?q=${encodeURIComponent(query)}`;
  const tabs = [
    { href: `${base}&tab=top`, label: "Top" },
    { href: `${base}&tab=people`, label: "People" },
    { href: `${base}&tab=posts`, label: "Posts" },
  ];
  const current = `${base}&tab=${["top", "people", "posts"].includes(tab) ? tab : "top"}`;

  return (
    <>
      <PageHeader title={`Results for “${query}”`} back>
        <Tabs items={tabs} current={current} />
      </PageHeader>

      <div className="border-b border-line px-4 py-3.5 sm:px-5 lg:hidden">
        <SearchBox initial={query} />
      </div>

      {tab !== "posts" && tags.length > 0 ? (
        <section className="border-b border-line px-4 py-4 sm:px-5">
          <h2 className="mb-2.5 text-ui font-semibold tracking-[-0.01em]">Topics</h2>
          <ul className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <li key={t.tag}>
                <Link
                  href={`/tag/${encodeURIComponent(t.tag)}`}
                  className="inline-flex items-baseline gap-2 rounded-full border border-line px-3.5 py-1.5 text-ui transition-colors hover:border-line-strong hover:bg-surface-2"
                >
                  <span className="font-medium">#{t.tag}</span>
                  <span className="tabular text-micro text-faint">{formatCount(t.posts)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab !== "posts" && people.length > 0 ? (
        <section className="border-b border-line py-2">
          <h2 className="px-4 py-2 text-ui font-semibold tracking-[-0.01em] sm:px-5">
            People
          </h2>
          <ul>
            {people.map((u) => (
              <li key={u.id}>
                <UserRow user={u} signedIn={!!viewer} />
              </li>
            ))}
          </ul>
          {tab !== "people" && people.length >= 3 ? (
            <Link
              href={`${base}&tab=people`}
              className="block px-4 py-2.5 text-ui text-accent hover:underline sm:px-5"
            >
              See all people matching “{query}”
            </Link>
          ) : null}
        </section>
      ) : null}

      {tab !== "people" ? (
        <>
          <h2 className="px-4 pt-4 pb-1 text-ui font-semibold tracking-[-0.01em] sm:px-5">
            Posts
          </h2>
          <Feed
            initial={posts}
            hasMore={hasMore}
            source={`search:${query}`}
            viewerHandle={viewer?.handle ?? null}
            empty={{
              title: `No posts match “${query}”`,
              body: isTagQuery
                ? "That topic hasn’t been used yet. Be the first to start it."
                : "Try a different phrase, or search for a person instead.",
            }}
          />
        </>
      ) : people.length === 0 ? (
        <EmptyState
          title={`No one matches “${query}”`}
          body="Check the spelling, or search for a post instead."
        />
      ) : null}
    </>
  );
}
