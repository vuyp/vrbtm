import Link from "next/link";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import {
  parseSearchQuery,
  searchPosts,
  searchTags,
  searchUsers,
  type PostSort,
} from "@/lib/queries";
import { PageHeader, Tabs } from "@/components/PageHeader";
import { SearchBox } from "@/components/SearchBox";
import { Feed } from "@/components/Feed";
import { UserRow } from "@/components/UserRow";
import { EmptyState } from "@/components/EmptyState";
import { formatCount } from "@/lib/format";
import { SearchIcon } from "@/components/Icons";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}): Promise<Metadata> {
  const { q } = await searchParams;
  return { title: q ? `${q} — search` : "Search" };
}

/** The operator language, documented where it's used rather than in a help page. */
const OPERATORS: { syntax: string; means: string }[] = [
  { syntax: "from:handle", means: "only that person’s posts" },
  { syntax: "#topic", means: "only posts under that topic" },
  { syntax: "has:poll", means: "posts carrying a poll" },
  { syntax: "has:links", means: "posts that link out" },
  { syntax: "min:50", means: "at least 50 likes" },
];

function OperatorHints({ base }: { base?: string }) {
  return (
    <section className="border-b border-line px-4 py-5 sm:px-5">
      <h2 className="text-ui font-semibold text-muted">Narrow it down</h2>
      <ul className="mt-2.5 flex flex-col gap-1.5">
        {OPERATORS.map((op) => (
          <li key={op.syntax} className="flex items-baseline gap-2.5 text-ui">
            {base ? (
              <Link
                href={`/search?q=${encodeURIComponent(`${base} ${op.syntax}`)}`}
                className="shrink-0 rounded-[6px] border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-meta text-accent transition-colors hover:border-accent-line"
              >
                {op.syntax}
              </Link>
            ) : (
              <code className="shrink-0 rounded-[6px] border border-line bg-surface-2 px-1.5 py-0.5 text-meta text-accent">
                {op.syntax}
              </code>
            )}
            <span className="text-muted">{op.means}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string; sort?: string }>;
}) {
  const viewer = await currentUser();
  const viewerId = viewer?.id ?? "";
  const { q = "", tab = "top", sort: rawSort = "latest" } = await searchParams;
  const query = q.trim();
  const sort: PostSort = rawSort === "top" ? "top" : "latest";

  if (!query) {
    return (
      <>
        <PageHeader title="Search" />
        <div className="border-b border-line px-4 py-3.5 sm:px-5">
          <SearchBox />
        </div>
        <EmptyState
          glyph="?"
          title="Search Verbatim"
          body="Find people, posts and topics. Try a name, a phrase, or a #hashtag."
        />
        <OperatorHints />
      </>
    );
  }

  const parsed = parseSearchQuery(query);
  const peopleQuery = parsed.from ?? parsed.text;
  const people = peopleQuery
    ? searchUsers(peopleQuery, viewerId, tab === "people" ? 40 : 3)
    : [];
  const tags = searchTags(parsed.tag ?? parsed.text, 6, viewerId);
  const { posts, hasMore } = searchPosts(query, viewerId, undefined, 0, sort);

  const base = `/search?q=${encodeURIComponent(query)}`;
  const tabs = [
    { href: `${base}&tab=top`, label: "Top" },
    { href: `${base}&tab=people`, label: "People" },
    { href: `${base}&tab=posts`, label: "Posts" },
  ];
  const current = `${base}&tab=${["top", "people", "posts"].includes(tab) ? tab : "top"}`;

  // Anything beyond plain words is worth showing back, so the operators that
  // silently narrowed the result are visible rather than mysterious.
  const filters = [
    parsed.from ? `from @${parsed.from}` : null,
    parsed.tag ? `#${parsed.tag}` : null,
    parsed.has ? `has ${parsed.has}` : null,
    parsed.minLikes > 0 ? `${parsed.minLikes}+ likes` : null,
  ].filter(Boolean) as string[];

  return (
    <>
      <PageHeader title={`Results for “${query}”`} back>
        <Tabs items={tabs} current={current} />
      </PageHeader>

      <div className="border-b border-line px-4 py-3.5 sm:px-5 lg:hidden">
        <SearchBox initial={query} />
      </div>

      {filters.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5 sm:px-5">
          <SearchIcon size={14} className="shrink-0 text-faint" />
          {filters.map((f) => (
            <span
              key={f}
              className="rounded-full bg-accent-soft px-2.5 py-1 text-meta font-medium text-accent"
            >
              {f}
            </span>
          ))}
          {parsed.text ? (
            <span className="text-meta text-muted">matching “{parsed.text}”</span>
          ) : null}
        </div>
      ) : null}

      {tab !== "posts" && tags.length > 0 ? (
        <section className="border-b border-line px-4 py-4 sm:px-5">
          <h2 className="mb-2 text-ui font-semibold text-muted">Topics</h2>
          <ul className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <li key={t.tag}>
                <Link
                  href={`/tag/${encodeURIComponent(t.tag)}`}
                  className="inline-flex items-baseline gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-ui transition-colors hover:border-accent-line hover:text-accent"
                >
                  <span className="font-medium">#{t.tag}</span>
                  <span className="text-micro text-faint">{formatCount(t.posts)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab !== "posts" && people.length > 0 ? (
        <section className="border-b border-line py-2">
          <h2 className="px-4 py-2 text-ui font-semibold text-muted sm:px-5">People</h2>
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
          <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2 sm:px-5">
            <h2 className="text-ui font-semibold text-muted">Posts</h2>
            <div className="flex items-center gap-1">
              {(["latest", "top"] as PostSort[]).map((s) => (
                <Link
                  key={s}
                  href={`${current}&sort=${s}`}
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
            </div>
          </div>
          <Feed
            key={`${query}-${sort}`}
            initial={posts}
            hasMore={hasMore}
            source={`search:${sort}:${query}`}
            viewerHandle={viewer?.handle ?? null}
            empty={{
              title: `No posts match “${query}”`,
              body: parsed.tag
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

      {posts.length === 0 && tab !== "people" ? (
        <OperatorHints base={parsed.text || query} />
      ) : null}
    </>
  );
}
