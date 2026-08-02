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
      <PageHeader title="Bookmarks" subtitle="Only you can see these" />
      <Feed
        initial={posts}
        hasMore={hasMore}
        source="bookmarks"
        viewerHandle={viewer.handle}
        empty={{
          title: "Nothing saved yet",
          body: "Bookmarks are private. Save a post and it waits for you here.",
          action: (
            <Link
              href="/explore"
              className="btn btn-primary"
            >
              Explore posts
            </Link>
          ),
        }}
      />
    </>
  );
}
