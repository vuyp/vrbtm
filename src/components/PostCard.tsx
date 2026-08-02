"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "./Avatar";
import { RichText } from "./RichText";
import { RelativeTime } from "./RelativeTime";
import { PostActions } from "./PostActions";
import { PollCard } from "./PollCard";
import { EditHistory } from "./EditHistory";
import { Menu, MenuItem } from "./Menu";
import { useToast } from "./Toast";
import { useComposer } from "./ComposerProvider";
import {
  deletePostAction,
  togglePinAction,
  toggleBlockAction,
  toggleMuteAction,
} from "@/lib/actions";
import { formatCount, formatExact } from "@/lib/format";
import { EDIT_WINDOW_MS } from "@/lib/validation";
import type { FeedPost } from "@/lib/types";
import {
  AtIcon,
  BlockIcon,
  HistoryIcon,
  LinkIcon,
  MoreIcon,
  MuteIcon,
  PencilIcon,
  PinIcon,
  RepostIcon,
  TrashIcon,
  UsersIcon,
  VerifiedBadge,
} from "./Icons";
import { UserHoverCard } from "./UserHoverCard";

function AuthorLine({
  post,
  stacked = false,
  signedIn = false,
  onShowHistory,
}: {
  post: FeedPost;
  stacked?: boolean;
  signedIn?: boolean;
  onShowHistory?: () => void;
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
    <VerifiedBadge size={15} className="shrink-0 text-accent" />
  ) : null;
  // The handle shrinks well before the name does, so a narrow column truncates
  // one thing legibly instead of two things halfway.
  const handle = (
    <span className="shrink-[4] truncate text-muted">@{post.author.handle}</span>
  );

  if (stacked) {
    return (
      <div className="min-w-0">
        <div className="flex items-center gap-1">
          {name}
          {badge}
        </div>
        {handle}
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
      {post.edited_at && onShowHistory ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onShowHistory();
          }}
          title="This post was edited — see what changed"
          className="shrink-0 text-meta text-faint transition-colors hover:text-accent hover:underline"
        >
          edited
        </button>
      ) : null}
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
      className="mt-2.5 block rounded-[15px] border border-line bg-surface/60 p-3 transition-colors hover:border-line-strong hover:bg-surface-2"
    >
      <div className="flex items-center gap-1.5 text-caption">
        <Avatar handle={q.author.handle} name={q.author.name} size={19} link={false} />
        <span className="truncate font-semibold">{q.author.name}</span>
        {q.author.verified ? <VerifiedBadge size={13} className="text-accent" /> : null}
        <span className="truncate text-muted">@{q.author.handle}</span>
        <span className="text-faint">·</span>
        <RelativeTime ts={q.created_at} className="text-muted" />
      </div>
      {/*
        Deliberately plain text, not RichText: this card is itself a link, and
        an anchor inside an anchor is invalid HTML. The quote stays one target.
      */}
      <p className="prose-post mt-1 line-clamp-6 text-ui text-ink/85">{q.body}</p>
    </Link>
  );
}

/** The badge that explains why a post's replies are limited. */
function ReplyPolicyNote({ post }: { post: FeedPost }) {
  if (post.reply_policy === "everyone") return null;
  const [icon, text] =
    post.reply_policy === "followed"
      ? [<UsersIcon key="u" size={14} />, "People the author follows can reply"]
      : [<AtIcon key="a" size={14} />, "Only people mentioned can reply"];
  return (
    <p className="mt-2.5 flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-meta text-muted">
      <span className="text-faint">{icon}</span>
      {text}
    </p>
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
  const composer = useComposer();
  const [historyOpen, setHistoryOpen] = useState(false);
  const href = `/${post.author.handle}/status/${post.id}`;
  const isAuthor = viewerHandle === post.author.handle;
  const focus = variant === "focus";
  const editable = isAuthor && Date.now() - post.created_at < EDIT_WINDOW_MS;
  // "Pinned" is a fact about a profile, not about a post — the label belongs
  // where the pinning happened, so only an explicitly pinned row wears it.
  const pinned = !!post.pinned;
  const isPinned = post.author.pinned_post_id === post.id;

  function openPost(e: React.MouseEvent) {
    if (focus) return;
    const target = e.target as HTMLElement;
    if (target.closest("a,button,[role='menu'],input,select,textarea")) return;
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

          {post.edited_at ? (
            <MenuItem
              icon={<HistoryIcon />}
              onClick={() => {
                close();
                setHistoryOpen(true);
              }}
            >
              See edit history
            </MenuItem>
          ) : null}

          {isAuthor ? (
            <>
              <div className="my-1 h-px bg-line" />
              {editable ? (
                <MenuItem
                  icon={<PencilIcon />}
                  onClick={() => {
                    close();
                    composer.open({ editing: { id: post.id, body: post.body } });
                  }}
                >
                  Edit post
                </MenuItem>
              ) : null}
              {post.reply_to_id === null ? (
                <MenuItem
                  icon={<PinIcon />}
                  onClick={async () => {
                    close();
                    const r = await togglePinAction(post.id);
                    toast(
                      r.active
                        ? "Pinned to the top of your profile."
                        : "Unpinned from your profile.",
                    );
                    router.refresh();
                  }}
                >
                  {isPinned ? "Unpin from profile" : "Pin to your profile"}
                </MenuItem>
              ) : null}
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
            </>
          ) : viewerHandle ? (
            <>
              <div className="my-1 h-px bg-line" />
              <MenuItem
                icon={<MuteIcon />}
                onClick={async () => {
                  close();
                  const r = await toggleMuteAction(post.author_id);
                  toast(
                    r.active
                      ? `Muted @${post.author.handle}. They won’t know.`
                      : `Unmuted @${post.author.handle}.`,
                  );
                  router.refresh();
                }}
              >
                Mute @{post.author.handle}
              </MenuItem>
              <MenuItem
                icon={<BlockIcon />}
                tone="danger"
                onClick={async () => {
                  close();
                  const r = await toggleBlockAction(post.author_id);
                  toast(
                    r.active
                      ? `Blocked @${post.author.handle}.`
                      : `Unblocked @${post.author.handle}.`,
                  );
                  router.refresh();
                }}
              >
                Block @{post.author.handle}
              </MenuItem>
            </>
          ) : null}
        </>
      )}
    </Menu>
  );

  const history = post.edited_at ? (
    <EditHistory
      postId={post.id}
      current={{ body: post.body, at: post.edited_at }}
      open={historyOpen}
      onClose={() => setHistoryOpen(false)}
    />
  ) : null;

  // ── Focused (thread subject) layout ──────────────────────────────────────
  if (focus) {
    return (
      <article data-post-id={post.id} className={`px-4 pt-3 pb-2 sm:px-5 ${className}`}>
        {isPinned ? (
          <p className="mb-2 flex items-center gap-1.5 pl-[3.6rem] text-caption font-medium text-muted">
            <PinIcon size={14} className="text-accent" />
            Pinned post
          </p>
        ) : null}

        <div className="flex items-start gap-3">
          <Avatar handle={post.author.handle} name={post.author.name} size={46} />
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
        {post.poll ? (
          <PollCard
            postId={post.id}
            poll={post.poll}
            signedIn={!!viewerHandle}
            isAuthor={isAuthor}
          />
        ) : null}
        <QuotedCard post={post} />
        <ReplyPolicyNote post={post} />

        <p className="mt-3.5 flex flex-wrap items-center gap-x-1.5 text-caption text-muted">
          <span>{formatExact(post.created_at)}</span>
          {post.edited_at ? (
            <>
              <span aria-hidden>·</span>
              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="text-accent hover:underline"
              >
                Edited
              </button>
            </>
          ) : null}
        </p>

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
        {history}
      </article>
    );
  }

  // ── Feed row ─────────────────────────────────────────────────────────────
  return (
    <article
      data-post-id={post.id}
      onClick={openPost}
      className={`group/post relative cursor-pointer px-[var(--row-x)] pt-[var(--row-y)] pb-1 transition-colors hover:bg-surface-hover sm:px-5 ${className}`}
    >
      {pinned ? (
        <div className="mb-1.5 flex items-center gap-1.5 pl-[3.4rem] text-caption font-medium text-muted">
          <PinIcon size={14} className="text-accent" />
          Pinned
        </div>
      ) : null}

      {post.reposted_by ? (
        <div className="mb-1.5 flex items-center gap-1.5 pl-[3.4rem] text-caption font-medium text-muted">
          <RepostIcon size={15} className="text-mint" />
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
            <Avatar
              handle={post.author.handle}
              name={post.author.name}
              className="size-[var(--avatar)]!"
            />
          </UserHoverCard>
          {connector ? (
            <span className="mt-1.5 w-px flex-1 bg-line" aria-hidden />
          ) : null}
        </div>

        <div className="min-w-0 flex-1 pb-1">
          <div className="flex items-start gap-2">
            <AuthorLine
              post={post}
              signedIn={!!viewerHandle}
              onShowHistory={() => setHistoryOpen(true)}
            />
            {overflow}
          </div>

          {post.reply_to_handle && !hideReplyContext ? (
            <p className="mt-0.5 text-caption text-muted">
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
          {post.poll ? (
            <PollCard
              postId={post.id}
              poll={post.poll}
              signedIn={!!viewerHandle}
              isAuthor={isAuthor}
            />
          ) : null}
          <QuotedCard post={post} />

          <PostActions post={post} signedIn={!!viewerHandle} className="mt-1.5" />
        </div>
      </div>
      {history}
    </article>
  );
}
