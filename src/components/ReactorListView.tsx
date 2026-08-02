import { notFound } from "next/navigation";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { getPost, getPostReactors } from "@/lib/queries";
import { PageHeader, Tabs } from "./PageHeader";
import { UserRow } from "./UserRow";
import { EmptyState } from "./EmptyState";
import { HeartIcon, RepostIcon } from "./Icons";
import { excerpt } from "@/lib/text";

/** Shared body for a post's "who liked" and "who reposted" lists. */
export async function ReactorListView({
  handle,
  postId,
  kind,
}: {
  handle: string;
  postId: string;
  kind: "likes" | "reposts";
}) {
  const viewer = await currentUser();
  const post = getPost(postId, viewer?.id ?? "");
  if (!post || post.author.handle.toLowerCase() !== handle.toLowerCase()) notFound();

  const people = getPostReactors({ postId, viewerId: viewer?.id ?? "", kind });
  const base = `/${post.author.handle}/status/${post.id}`;

  return (
    <>
      <PageHeader title={kind === "likes" ? "Liked by" : "Reposted by"} back>
        <Tabs
          current={`${base}/${kind}`}
          items={[
            { href: `${base}/likes`, label: "Likes" },
            { href: `${base}/reposts`, label: "Reposts" },
          ]}
        />
      </PageHeader>

      <Link
        href={base}
        className="block border-b border-line px-4 py-3 transition-colors hover:bg-surface-hover sm:px-5"
      >
        <p className="text-caption text-muted">
          On @{post.author.handle}’s post
        </p>
        <p className="mt-0.5 text-ui text-ink/85">{excerpt(post.body, 120)}</p>
      </Link>

      {people.length === 0 ? (
        <EmptyState
          icon={kind === "likes" ? <HeartIcon size={20} /> : <RepostIcon size={20} />}
          title={kind === "likes" ? "No likes yet" : "No reposts yet"}
          body={
            kind === "likes"
              ? "When someone likes this post, they’ll be listed here."
              : "When someone reposts this, they’ll be listed here."
          }
        />
      ) : (
        <ul>
          {people.map((u) => (
            <li key={u.id} className="border-b border-line">
              <UserRow user={u} signedIn={!!viewer} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
