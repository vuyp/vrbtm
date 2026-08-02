import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getNotifications, getUnreadCount } from "@/lib/queries";
import { PageHeader, Tabs } from "@/components/PageHeader";
import { Avatar } from "@/components/Avatar";
import { EmptyState } from "@/components/EmptyState";
import { RelativeTime } from "@/components/RelativeTime";
import { MarkNotificationsRead } from "@/components/MarkNotificationsRead";
import { excerpt } from "@/lib/text";
import type { Notification, NotificationType } from "@/lib/types";
import {
  BellIcon,
  HeartIcon,
  QuoteIcon,
  ReplyIcon,
  RepostIcon,
  UserIcon,
  VerifiedBadge,
} from "@/components/Icons";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

const MARKS: Record<
  NotificationType,
  { icon: React.ReactNode; tone: string; verb: string }
> = {
  like: { icon: <HeartIcon size={18} filled />, tone: "text-rose", verb: "liked your post" },
  repost: { icon: <RepostIcon size={18} />, tone: "text-mint", verb: "reposted your post" },
  reply: { icon: <ReplyIcon size={18} />, tone: "text-muted", verb: "replied to you" },
  quote: { icon: <QuoteIcon size={18} />, tone: "text-muted", verb: "quoted your post" },
  follow: { icon: <UserIcon size={18} />, tone: "text-verified", verb: "followed you" },
  mention: { icon: <ReplyIcon size={18} />, tone: "text-muted", verb: "mentioned you" },
};

/** "Mira", "Mira and Dev", "Mira, Dev and 12 others". */
function describeActors(n: Notification) {
  const [first, second] = n.actors;
  const others = n.count - Math.min(n.actors.length, 2);
  return (
    <>
      <span className="inline-flex items-center gap-1 font-semibold">
        {first.name}
        {first.verified ? <VerifiedBadge size={13} className="text-verified" /> : null}
      </span>
      {second && others <= 0 ? <> and <span className="font-semibold">{second.name}</span></> : null}
      {second && others > 0 ? (
        <>
          , <span className="font-semibold">{second.name}</span> and {others}{" "}
          {others === 1 ? "other" : "others"}
        </>
      ) : null}
      {!second && others > 0 ? (
        <>
          {" "}
          and {others} {others === 1 ? "other" : "others"}
        </>
      ) : null}
    </>
  );
}

function Row({ n }: { n: Notification }) {
  const mark = MARKS[n.type];
  const href = n.post
    ? `/${n.post.author_handle}/status/${n.post.id}`
    : `/${n.actors[0].handle}`;

  return (
    <Link
      href={href}
      className={`relative flex gap-3 border-b border-line py-3.5 pr-4 pl-4 transition-colors hover:bg-surface-hover sm:pr-5 sm:pl-5 ${
        n.unread ? "bg-surface/60" : ""
      }`}
    >
      <span className={`mt-0.5 w-5 shrink-0 ${mark.tone}`}>{mark.icon}</span>

      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap gap-1.5">
          {n.actors.slice(0, 6).map((a) => (
            <Avatar key={a.id} handle={a.handle} name={a.name} size={30} link={false} />
          ))}
        </span>
        <span className="mt-2 block text-ui leading-snug">
          {describeActors(n)}{" "}
          <span className="text-muted">{mark.verb}</span>{" "}
          <RelativeTime ts={n.created_at} className="text-faint" />
        </span>
        {n.post ? (
          <span className="mt-1 block text-caption leading-snug text-muted">
            {excerpt(n.post.body, 120)}
          </span>
        ) : null}
      </span>

      {n.unread ? (
        <span
          aria-label="Unread"
          className="mt-2 size-1.5 shrink-0 self-start rounded-full bg-accent"
        />
      ) : null}
    </Link>
  );
}

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const viewer = await currentUser();
  if (!viewer) redirect("/login?next=/notifications");

  const { tab = "all" } = await searchParams;
  const all = getNotifications(viewer.id);
  const unread = getUnreadCount(viewer.id);
  const list =
    tab === "mentions"
      ? all.filter((n) => n.type === "mention" || n.type === "reply" || n.type === "quote")
      : all;

  const unreadRows = list.filter((n) => n.unread);
  const groups: { label: string | null; rows: Notification[] }[] = unreadRows.length
    ? [
        { label: "New", rows: unreadRows },
        { label: "Earlier", rows: list.filter((n) => !n.unread) },
      ]
    : [{ label: null, rows: list }];

  return (
    <>
      <MarkNotificationsRead unread={unread} />

      <PageHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} new` : undefined}
      >
        <Tabs
          current={`/notifications?tab=${tab === "mentions" ? "mentions" : "all"}`}
          items={[
            { href: "/notifications?tab=all", label: "All" },
            { href: "/notifications?tab=mentions", label: "Mentions" },
          ]}
        />
      </PageHeader>

      {list.length === 0 ? (
        <EmptyState
          icon={<BellIcon size={20} />}
          title={tab === "mentions" ? "No mentions yet" : "Nothing yet"}
          body={
            tab === "mentions"
              ? "When someone replies to you or quotes you, it lands here."
              : "Likes, reposts, replies and new followers all show up here."
          }
        />
      ) : (
        <>
          {/*
            Split rather than tinted: an unread run reads as a section with a
            heading, so the rest of the list stays plain instead of every recent
            row being washed in colour.
          */}
          {groups.map(({ label, rows }) =>
            rows.length === 0 ? null : (
              <section key={label ?? "all"}>
                {label ? (
                  <h2 className="border-b border-line px-4 pt-4 pb-2 text-meta font-semibold tracking-[0.06em] text-muted uppercase sm:px-5">
                    {label}
                  </h2>
                ) : null}
                <ol>
                  {rows.map((n) => (
                    <li key={n.id}>
                      <Row n={n} />
                    </li>
                  ))}
                </ol>
              </section>
            ),
          )}
        </>
      )}
    </>
  );
}
