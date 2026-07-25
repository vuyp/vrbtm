import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getAncestors, getPost, getReplies } from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { PostCard } from "@/components/PostCard";
import { Composer } from "@/components/Composer";
import { Feed } from "@/components/Feed";
import { excerpt } from "@/lib/text";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string; id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = getPost(id, "");
  if (!post) return { title: "Post not found" };
  return {
    title: `${post.author.name} on Verbatim`,
    description: excerpt(post.body, 160),
  };
}

export default async function StatusPage({
  params,
}: {
  params: Promise<{ handle: string; id: string }>;
}) {
  const viewer = await currentUser();
  const viewerId = viewer?.id ?? "";
  const { handle, id } = await params;

  const post = getPost(id, viewerId);
  if (!post) notFound();

  // Keep the canonical URL honest if someone lands on the wrong handle.
  if (post.author.handle.toLowerCase() !== handle.toLowerCase()) {
    notFound();
  }

  const ancestors = getAncestors(id, viewerId);
  const { posts: replies, hasMore } = getReplies(id, viewerId);

  return (
    <>
      <PageHeader title="Thread" back />

      {ancestors.length > 0 ? (
        <div className="pt-1">
          {ancestors.map((a) => (
            <PostCard
              key={a.id}
              post={a}
              viewerHandle={viewer?.handle ?? null}
              connector
            />
          ))}
        </div>
      ) : null}

      <div className="border-b border-line">
        <PostCard post={post} viewerHandle={viewer?.handle ?? null} variant="focus" />
      </div>

      {viewer ? (
        <div className="border-b border-line px-4 py-3.5 sm:px-5">
          <Composer
            viewer={viewer}
            replyTo={{ id: post.id, handle: post.author.handle }}
            placeholder="Add your reply"
          />
        </div>
      ) : (
        <div className="border-b border-line px-4 py-4 text-center text-[14.5px] text-muted sm:px-5">
          <Link href="/login" className="font-semibold text-accent hover:underline">
            Sign in
          </Link>{" "}
          to reply to @{post.author.handle}.
        </div>
      )}

      <Feed
        initial={replies}
        hasMore={hasMore}
        source={`replies:${post.id}`}
        viewerHandle={viewer?.handle ?? null}
        hideReplyContext
        empty={{
          title: "No replies yet",
          body: "Be the first to respond — thoughtfully, ideally.",
        }}
      />
    </>
  );
}
