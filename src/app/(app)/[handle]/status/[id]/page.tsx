import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import {
  getAncestors,
  getPost,
  getReactorFaces,
  getRelationship,
  getThreadContinuation,
  getThreadReplies,
  type ReplySort,
} from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { PostCard } from "@/components/PostCard";
import { Composer } from "@/components/Composer";
import { ReplyBranches } from "@/components/ReplyBranches";
import { ReadingProgress } from "@/components/ReadingProgress";
import { excerpt } from "@/lib/text";
import { AtIcon, UsersIcon } from "@/components/Icons";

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

const SORTS: { key: ReplySort; label: string }[] = [
  { key: "relevant", label: "Most relevant" },
  { key: "newest", label: "Newest" },
  { key: "oldest", label: "Oldest" },
];

export default async function StatusPage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string; id: string }>;
  searchParams: Promise<{ sort?: string }>;
}) {
  const viewer = await currentUser();
  const viewerId = viewer?.id ?? "";
  const { handle, id } = await params;
  const { sort: rawSort } = await searchParams;
  const sort = (SORTS.find((s) => s.key === rawSort)?.key ?? "relevant") as ReplySort;

  const post = getPost(id, viewerId);
  if (!post) notFound();

  // Keep the canonical URL honest if someone lands on the wrong handle.
  if (post.author.handle.toLowerCase() !== handle.toLowerCase()) {
    notFound();
  }

  // A block is mutual and total, including the permalink.
  if (viewer && post.author_id !== viewer.id) {
    const rel = getRelationship(viewer.id, post.author_id);
    if (rel.blocked || rel.blockedBy) notFound();
  }

  const ancestors = getAncestors(id, viewerId);
  const continuation = getThreadContinuation(id, viewerId);
  const { branches, hasMore } = getThreadReplies({ postId: id, viewerId, sort });
  const faces = getReactorFaces(id, 5);
  const replyCount = post.reply_count - continuation.length;

  return (
    <>
      <ReadingProgress />
      <PageHeader
        title="Thread"
        subtitle={
          continuation.length > 0
            ? `${continuation.length + 1} parts by @${post.author.handle}`
            : undefined
        }
        back
      />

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
        <PostCard
          post={post}
          viewerHandle={viewer?.handle ?? null}
          variant="focus"
          faces={faces}
        />
      </div>

      {/*
        The author's own continuation belongs to the post, not to the replies —
        it reads as one piece of writing, so it renders as one before anybody
        else's answer interrupts it.
      */}
      {continuation.length > 0 ? (
        <section aria-label="The rest of this thread">
          {continuation.map((part, i) => (
            <div key={part.id} className="border-b border-line">
              <PostCard
                post={part}
                viewerHandle={viewer?.handle ?? null}
                hideReplyContext
                connector={i < continuation.length - 1}
              />
            </div>
          ))}
        </section>
      ) : null}

      {viewer ? (
        post.can_reply ? (
          <div className="border-b border-line px-4 py-3.5 sm:px-5">
            <Composer
              viewer={viewer}
              replyTo={{ id: post.id, handle: post.author.handle }}
              placeholder="Add your reply"
            />
          </div>
        ) : (
          <div className="flex items-center gap-2 border-b border-line px-4 py-4 text-ui text-muted sm:px-5">
            {post.reply_policy === "followed" ? (
              <UsersIcon size={17} className="shrink-0 text-faint" />
            ) : (
              <AtIcon size={17} className="shrink-0 text-faint" />
            )}
            {post.reply_policy === "followed"
              ? `@${post.author.handle} limited replies to people they follow.`
              : `@${post.author.handle} limited replies to the people mentioned here.`}
          </div>
        )
      ) : (
        <div className="border-b border-line px-4 py-4 text-center text-ui text-muted sm:px-5">
          <Link href="/login" className="font-semibold text-accent hover:underline">
            Sign in
          </Link>{" "}
          to reply to @{post.author.handle}.
        </div>
      )}

      {replyCount > 0 ? (
        <nav
          aria-label="Sort replies"
          className="flex items-center gap-1 border-b border-line px-4 py-2 sm:px-5"
        >
          <span className="mr-1 text-meta text-faint">Replies</span>
          {SORTS.map((s) => (
            <Link
              key={s.key}
              href={`/${handle}/status/${id}?sort=${s.key}`}
              scroll={false}
              aria-current={s.key === sort ? "true" : undefined}
              className={`rounded-full px-2.5 py-1 text-meta font-medium transition-colors ${
                s.key === sort
                  ? "bg-accent-soft text-accent"
                  : "text-muted hover:bg-surface-2 hover:text-ink"
              }`}
            >
              {s.label}
            </Link>
          ))}
        </nav>
      ) : null}

      <ReplyBranches
        key={sort}
        initial={branches}
        hasMore={hasMore}
        postId={post.id}
        viewerHandle={viewer?.handle ?? null}
        sort={sort}
      />
    </>
  );
}
