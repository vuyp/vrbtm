"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "./Avatar";
import { RichText } from "./RichText";
import { RelativeTime } from "./RelativeTime";
import { PostActions } from "./PostActions";
import { Menu, MenuItem } from "./Menu";
import { useToast } from "./Toast";
import { deletePostAction } from "@/lib/actions";
import { formatCount, formatExact } from "@/lib/format";
import type { FeedPost } from "@/lib/types";
import { LinkIcon, MoreIcon, RepostIcon, TrashIcon, VerifiedBadge } from "./Icons";
import { UserHoverCard } from "./UserHoverCard";

function AuthorLine({
  post,
  stacked = false,
  signedIn = false,
}: {
  post: FeedPost;
  stacked?: boolean;
  signedIn?: boolean;
}) {
  const name = (
    <UserHoverCard handle={post.author.handle} signedIn={signedIn} className="min-w-0">
      <Link
        href={`/${post.author.handle}`}
        onClick={(e) => e.stopPropagation()}
        className="truncate font-semibold tracking-[-0.01em] hover:underline underline-offset-2"
      >
        {post.author.name}
      </Link>
    </UserHoverCard>
  );
  const badge = post.author.verified ? (
    <VerifiedBadge size={15} className="shrink-0 text-verified" />
  ) : null;
  // The handle shrinks well before the name does, so a narrow column truncates
  // one thing legibly instead of two things halfway — and on a phone, where
  // even that meant two half-words, it steps out of the line entirely.
  const handle = (
    <span className="hidden shrink-[4] truncate text-muted sm:inline">
      @{post.author.handle}
    </span>
  );

  if (stacked) {
    return (
      <div className="min-w-0 text-body">
        <div className="flex items-center gap-1">
          {name}
          {badge}
        </div>
        <span className="truncate text-muted">@{post.author.handle}</span>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 items-center gap-1 text-body">
      {name}
      {badge}
      {handle}
      <span className="text-faint">·</span>
      {/*
        The timestamp is the row's permalink. Without it the only way into a
        post is the card's click handler — nothing to tab to, middle-click,
        copy the address of, or crawl.
      */}
      <Link
        href={`/${post.author.handle}/status/${post.id}`}
        onClick={(e) => e.stopPropagation()}
        className="shrink-0 text-muted hover:underline"
      >
        <RelativeTime ts={post.created_at} />
      </Link>
    </div>
  );
}

function QuotedCard({ post }: { post: FeedPost }) {
  const q = post.quoted;
  if (!q) return null;
  return (
    <Link
      href={`/${q.author.handle}/status/${q.id}`}
      onClick={(e) => e.stopPropagation()}
      className="mt-2.5 block rounded-[14px] border border-line p-3 transition-colors hover:border-line-strong hover:bg-surface-2"
    >
      <div className="flex items-center gap-1.5 text-caption">
        <Avatar handle={q.author.handle} name={q.author.name} size={18} link={false} />
        <span className="truncate font-semibold">{q.author.name}</span>
        {q.author.verified ? <VerifiedBadge size={13} className="text-verified" /> : null}
        <span className="truncate text-muted">@{q.author.handle}</span>
        <span className="text-faint">·</span>
        <RelativeTime ts={q.created_at} className="text-muted" />
      </div>
      {/*
        Deliberately plain text, not RichText: this card is itself a link, and
        an anchor inside an anchor is invalid HTML. The quote stays one target.
      */}
      <p className="prose-post mt-1 line-clamp-5 text-ui text-muted">{q.body}</p>
    </Link>
  );
}

export type PostCardProps = {
  post: FeedPost;
  viewerHandle: string | null;
  /** `feed` is the compact list row; `focus` is the subject of a thread page. */
  variant?: "feed" | "focus";
  /** Draws a connector line down to the next card — used for thread ancestors. */
  connector?: boolean;
  /** Inside a thread every reply targets the same post, so the label is noise. */
  hideReplyContext?: boolean;
  /** A few of the people who liked this, shown as a facepile on the focus view. */
  faces?: { handle: string; name: string }[];
  className?: string;
};

export function PostCard({
  post,
  viewerHandle,
  variant = "feed",
  connector = false,
  hideReplyContext = false,
  faces = [],
  className = "",
}: PostCardProps) {
  const router = useRouter();
  const { toast } = useToast();
  const href = `/${post.author.handle}/status/${post.id}`;
  const isAuthor = viewerHandle === post.author.handle;
  const focus = variant === "focus";

  function openPost(e: React.MouseEvent) {
    if (focus) return;
    const target = e.target as HTMLElement;
    if (target.closest("a,button,[role='menu']")) return;
    if (window.getSelection()?.toString()) return;
    router.push(href);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${href}`);
      toast("Link copied to your clipboard.", { tone: "success" });
    } catch {
      toast("Couldn’t copy the link.", { tone: "error" });
    }
  }

  const overflow = (
    <Menu
      align="end"
      className="-mr-1.5 shrink-0"
      trigger={({ toggle }) => (
        <button
          type="button"
          aria-label="More options"
          onClick={(e) => {
            e.stopPropagation();
            toggle();
          }}
          className="grid size-8 place-items-center rounded-full text-faint transition-colors hover:bg-accent-soft hover:text-accent"
        >
          <MoreIcon size={18} />
        </button>
      )}
    >
      {(close) => (
        <>
          <MenuItem
            icon={<LinkIcon />}
            onClick={() => {
              close();
              copyLink();
            }}
          >
            Copy link to post
          </MenuItem>
          {isAuthor ? (
            <MenuItem
              icon={<TrashIcon />}
              tone="danger"
              onClick={async () => {
                close();
                await deletePostAction(post.id);
                toast("Post deleted.");
                router.refresh();
              }}
            >
              Delete post
            </MenuItem>
          ) : null}
        </>
      )}
    </Menu>
  );

  // ── Focused (thread subject) layout ──────────────────────────────────────
  if (focus) {
    return (
      <article data-post-id={post.id} className={`px-4 pt-3 pb-2 sm:px-5 ${className}`}>
        <div className="flex items-start gap-3">
          <Avatar handle={post.author.handle} name={post.author.name} size={44} />
          <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
            <AuthorLine post={post} stacked signedIn={!!viewerHandle} />
            {overflow}
          </div>
        </div>

        {post.reply_to_handle ? (
          <p className="mt-2.5 text-ui text-muted">
            Replying to{" "}
            <Link
              href={`/${post.reply_to_handle}`}
              className="text-accent hover:underline"
            >
              @{post.reply_to_handle}
            </Link>
          </p>
        ) : null}

        <RichText
          body={post.body}
          className="mt-3 text-headline leading-[1.45] tracking-[-0.014em]"
        />
        <QuotedCard post={post} />

        <p className="mt-3.5 text-caption text-faint">{formatExact(post.created_at)}</p>

        {post.like_count + post.repost_count + post.quote_count > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-line py-3 text-caption text-muted">
            {faces.length > 0 ? (
              <Link
                href={`${href}/likes`}
                aria-label="See everyone who liked this post"
                className="flex -space-x-2 transition-opacity hover:opacity-85"
              >
                {faces.map((f) => (
                  <span key={f.handle} className="ring-2 ring-canvas rounded-full">
                    <Avatar handle={f.handle} name={f.name} size={22} link={false} />
                  </span>
                ))}
              </Link>
            ) : null}
            {post.repost_count > 0 ? (
              <Link href={`${href}/reposts`} className="hover:underline">
                <b className="tabular font-semibold text-ink">
                  {formatCount(post.repost_count)}
                </b>{" "}
                {post.repost_count === 1 ? "repost" : "reposts"}
              </Link>
            ) : null}
            {post.quote_count > 0 ? (
              <span>
                <b className="tabular font-semibold text-ink">
                  {formatCount(post.quote_count)}
                </b>{" "}
                {post.quote_count === 1 ? "quote" : "quotes"}
              </span>
            ) : null}
            {post.like_count > 0 ? (
              <Link href={`${href}/likes`} className="hover:underline">
                <b className="tabular font-semibold text-ink">
                  {formatCount(post.like_count)}
                </b>{" "}
                {post.like_count === 1 ? "like" : "likes"}
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="mt-3 border-t border-line" />
        )}

        <PostActions post={post} signedIn={!!viewerHandle} className="mt-1 max-w-none" />
      </article>
    );
  }

  // ── Feed row ─────────────────────────────────────────────────────────────
  return (
    <article
      data-post-id={post.id}
      onClick={openPost}
      className={`group/post relative cursor-pointer px-4 pt-3 pb-2 transition-colors hover:bg-surface-hover sm:px-5 ${className}`}
    >
      {post.reposted_by ? (
        <div className="mb-1.5 flex items-center gap-1.5 pl-[3.25rem] text-meta font-medium text-muted">
          <RepostIcon size={14} className="text-faint" />
          <Link
            href={`/${post.reposted_by.handle}`}
            onClick={(e) => e.stopPropagation()}
            className="hover:underline"
          >
            {post.reposted_by.handle === viewerHandle
              ? "You reposted"
              : `${post.reposted_by.name} reposted`}
          </Link>
        </div>
      ) : null}

      <div className="flex gap-3">
        <div className="flex shrink-0 flex-col items-center">
          <UserHoverCard handle={post.author.handle} signedIn={!!viewerHandle}>
            <Avatar handle={post.author.handle} name={post.author.name} size={40} />
          </UserHoverCard>
          {connector ? (
            <span className="mt-1.5 w-px flex-1 bg-line" aria-hidden />
          ) : null}
        </div>

        <div className="min-w-0 flex-1 pb-1">
          <div className="flex items-start gap-2">
            <AuthorLine post={post} signedIn={!!viewerHandle} />
            {overflow}
          </div>

          {post.reply_to_handle && !hideReplyContext ? (
            <p className="mt-0.5 text-meta text-muted">
              Replying to{" "}
              <Link
                href={`/${post.reply_to_handle}`}
                onClick={(e) => e.stopPropagation()}
                className="text-accent hover:underline"
              >
                @{post.reply_to_handle}
              </Link>
            </p>
          ) : null}

          <RichText body={post.body} className="mt-1 text-body" />
          <QuotedCard post={post} />

          <PostActions post={post} signedIn={!!viewerHandle} className="mt-1.5" />
        </div>
      </div>
    </article>
  );
}
