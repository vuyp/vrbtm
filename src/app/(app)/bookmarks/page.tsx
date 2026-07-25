import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getBookmarks } from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { Feed } from "@/components/Feed";

export const metadata: Metadata = { title: "Bookmarks" };
export const dynamic = "force-dynamic";

export default async function BookmarksPage() {
  const viewer = await currentUser();
  if (!viewer) redirect("/login?next=/bookmarks");

  const { posts, hasMore } = getBookmarks(viewer.id);

  return (
    <>
      <PageHeader title="Bookmarks" subtitle={`@${viewer.handle}`} />
      <Feed
        initial={posts}
        hasMore={hasMore}
        source="bookmarks"
        viewerHandle={viewer.handle}
        empty={{
          title: "Nothing saved yet",
          body: "Bookmark a post and it will wait for you here — private, and only yours.",
          action: (
            <Link
              href="/explore"
              className="rounded-full bg-accent px-5 py-2.5 text-[14.5px] font-semibold text-on-accent transition hover:brightness-110"
            >
              Find something to save
            </Link>
          ),
        }}
      />
    </>
  );
}
