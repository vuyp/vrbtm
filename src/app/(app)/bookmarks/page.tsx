import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getBookmarks } from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { Feed } from "@/components/Feed";
import { FilterBox } from "@/components/FilterBox";

export const metadata: Metadata = { title: "Bookmarks" };
export const dynamic = "force-dynamic";

export default async function BookmarksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const viewer = await currentUser();
  if (!viewer) redirect("/login?next=/bookmarks");

  const { q = "" } = await searchParams;
  const query = q.trim();
  const { posts, hasMore } = getBookmarks(viewer.id, undefined, 0, query);

  return (
    <>
      <PageHeader title="Bookmarks" subtitle="Private — only you can see this" />

      <div className="border-b border-line px-4 py-3 sm:px-5">
        <FilterBox
          initial={query}
          basePath="/bookmarks"
          placeholder="Search what you’ve saved"
        />
      </div>

      <Feed
        key={query}
        initial={posts}
        hasMore={hasMore}
        source={query ? `bookmarks:${query}` : "bookmarks"}
        viewerHandle={viewer.handle}
        empty={
          query
            ? {
                title: `Nothing saved matches “${query}”`,
                body: "Try a different word, or clear the filter to see everything you’ve kept.",
              }
            : {
                title: "Nothing saved yet",
                body: "Bookmark a post and it will wait for you here — private, and only yours.",
                action: (
                  <Link
                    href="/explore"
                    className="rounded-full bg-accent px-5 py-2.5 text-ui font-semibold text-on-accent transition hover:brightness-110"
                  >
                    Find something to save
                  </Link>
                ),
              }
        }
      />
    </>
  );
}
