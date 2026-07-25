import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getTagPosts } from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { Feed } from "@/components/Feed";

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
}: {
  params: Promise<{ tag: string }>;
}) {
  const viewer = await currentUser();
  const { tag } = await params;
  const name = decodeURIComponent(tag).replace(/^#/, "");
  const { posts, hasMore } = getTagPosts(name, viewer?.id ?? "");

  return (
    <>
      <PageHeader
        title={`#${name}`}
        subtitle="Topic"
        back
      />
      <Feed
        initial={posts}
        hasMore={hasMore}
        source={`tag:${name}`}
        viewerHandle={viewer?.handle ?? null}
        empty={{
          title: `Nothing tagged #${name} yet`,
          body: "Use the tag in a post and you’ll start this topic off.",
        }}
      />
    </>
  );
}
