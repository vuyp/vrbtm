import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import {
  getNotifications,
  getUnreadCount,
  type NotificationFilter,
} from "@/lib/queries";
import { PageHeader, Tabs } from "@/components/PageHeader";
import { Avatar } from "@/components/Avatar";
import { EmptyState } from "@/components/EmptyState";
import { RelativeTime } from "@/components/RelativeTime";
import { MarkNotificationsRead } from "@/components/MarkNotificationsRead";
import { ClearNotifications } from "@/components/ClearNotifications";
import { excerpt } from "@/lib/text";
import type { Notification, NotificationType } from "@/lib/types";
import {
  HeartIcon,
  QuoteIcon,
  ReplyIcon,
  RepostIcon,
  UserIcon,
  AtIcon,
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
  mention: { icon: <AtIcon size={17} />, tone: "text-accent", verb: "mentioned you" },
};

const FILTERS: { key: NotificationFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "mentions", label: "Conversations" },
  { key: "reactions", label: "Reactions" },
  { key: "follows", label: "Follows" },
];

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
      {second && others <= 0 ? (
        <>
          {" "}
          and <span className="font-semibold">{second.name}</span>
        </>
      ) : null}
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
      className={`relative flex gap-3 border-b border-line px-4 py-3.5 transition-colors hover:bg-surface-hover sm:px-5 ${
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
        <span className="mt-1.5 block text-ui leading-snug">
          {describeActors(n)}{" "}
          <span className="text-muted">
            {mark.verb} · <RelativeTime ts={n.created_at} className="text-faint" />
          </span>
        </span>
        {n.post ? (
          <span className="mt-1 block text-caption leading-snug text-muted">
            {excerpt(n.post.body, 120)}
          </span>
        ) : null}
      </span>
    </Link>
  );
}

const BLANK: Record<NotificationFilter, { title: string; body: string }> = {
  all: {
    title: "Nothing yet",
    body: "Likes, reposts, replies and new followers all show up here.",
  },
  mentions: {
    title: "No conversations yet",
    body: "When someone replies to you, quotes you or says your name, it lands here.",
  },
  reactions: {
    title: "No reactions yet",
    body: "Likes and reposts of your writing collect here.",
  },
  follows: {
    title: "No new followers yet",
    body: "Post something worth following and this fills up.",
  },
};

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const viewer = await currentUser();
  if (!viewer) redirect("/login?next=/notifications");

  const { tab } = await searchParams;
  const filter = (FILTERS.find((f) => f.key === tab)?.key ?? "all") as NotificationFilter;
  const list = getNotifications(viewer.id, 60, filter);
  const unread = getUnreadCount(viewer.id);
  const blank = BLANK[filter];

  return (
    <>
      <MarkNotificationsRead unread={unread} />

      <PageHeader
        title="Notifications"
        subtitle={unread > 0 ? `${unread} new` : undefined}
        right={list.length > 0 ? <ClearNotifications /> : undefined}
      >
        <Tabs
          current={`/notifications?tab=${filter}`}
          items={FILTERS.map((f) => ({
            href: `/notifications?tab=${f.key}`,
            label: f.label,
          }))}
        />
      </PageHeader>

      {list.length === 0 ? (
        <EmptyState glyph="!" title={blank.title} body={blank.body} />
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
