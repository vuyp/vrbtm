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
  like: { icon: <HeartIcon size={17} filled />, tone: "text-rose", verb: "liked your post" },
  repost: { icon: <RepostIcon size={17} />, tone: "text-mint", verb: "reposted your post" },
  reply: { icon: <ReplyIcon size={17} />, tone: "text-accent", verb: "replied to you" },
  quote: { icon: <QuoteIcon size={17} />, tone: "text-accent", verb: "quoted your post" },
  follow: { icon: <UserIcon size={17} />, tone: "text-sky", verb: "followed you" },
  mention: { icon: <ReplyIcon size={17} />, tone: "text-accent", verb: "mentioned you" },
};

/** "Mira", "Mira and Dev", "Mira, Dev and 12 others". */
function describeActors(n: Notification) {
  const [first, second] = n.actors;
  const others = n.count - Math.min(n.actors.length, 2);
  return (
    <>
      <span className="inline-flex items-center gap-1 font-semibold">
        {first.name}
        {first.verified ? <VerifiedBadge size={13} className="text-accent" /> : null}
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
      className={`relative flex gap-3 border-b border-line px-4 py-3.5 transition-colors hover:bg-surface/55 sm:px-5 ${
        n.unread ? "bg-accent-soft/40" : ""
      }`}
    >
      {n.unread ? (
        <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-accent" />
      ) : null}

      <span className={`mt-0.5 shrink-0 ${mark.tone}`}>{mark.icon}</span>

      <span className="min-w-0 flex-1">
        <span className="flex gap-1.5">
          {n.actors.map((a) => (
            <Avatar key={a.id} handle={a.handle} name={a.name} size={32} link={false} />
          ))}
        </span>
        <span className="mt-1.5 block text-[14.5px] leading-snug">
          {describeActors(n)}{" "}
          <span className="text-muted">
            {mark.verb} · <RelativeTime ts={n.created_at} className="text-faint" />
          </span>
        </span>
        {n.post ? (
          <span className="mt-1 block text-[14px] leading-snug text-muted">
            {excerpt(n.post.body, 120)}
          </span>
        ) : null}
      </span>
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
          glyph="!"
          title={tab === "mentions" ? "No mentions yet" : "Nothing yet"}
          body={
            tab === "mentions"
              ? "When someone replies to you or quotes you, it lands here."
              : "Likes, reposts, replies and new followers all show up here."
          }
        />
      ) : (
        <ol>
          {list.map((n) => (
            <li key={n.id}>
              <Row n={n} />
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
