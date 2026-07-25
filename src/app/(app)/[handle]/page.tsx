import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import {
  getRelationship,
  getUserByHandle,
  getUserPosts,
  type ProfileTab,
} from "@/lib/queries";
import { bannerStyle } from "@/components/Avatar";
import { Avatar } from "@/components/Avatar";
import { PageHeader, Tabs } from "@/components/PageHeader";
import { Feed } from "@/components/Feed";
import { FollowButton } from "@/components/FollowButton";
import { formatCount, formatJoined, prettyUrl } from "@/lib/format";
import { CalendarIcon, LinkIcon, PinIcon, VerifiedBadge } from "@/components/Icons";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const user = getUserByHandle(handle);
  if (!user) return { title: "Profile not found" };
  return {
    title: `${user.name} (@${user.handle})`,
    description: user.bio || `${user.name} on Verbatim.`,
  };
}

const TABS: { key: ProfileTab; label: string }[] = [
  { key: "posts", label: "Posts" },
  { key: "replies", label: "Replies" },
  { key: "likes", label: "Likes" },
];

function Stat({ href, value, label }: { href: string; value: number; label: string }) {
  return (
    <Link href={href} className="group flex items-baseline gap-1.5">
      <span className="tabular text-[15px] font-semibold group-hover:underline">
        {formatCount(value)}
      </span>
      <span className="text-[14px] text-muted group-hover:underline">{label}</span>
    </Link>
  );
}

export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const viewer = await currentUser();
  const { handle } = await params;
  const { tab } = await searchParams;

  const user = getUserByHandle(handle);
  if (!user) notFound();

  const isSelf = viewer?.id === user.id;
  const { following, followsYou } = viewer
    ? getRelationship(viewer.id, user.id)
    : { following: false, followsYou: false };

  const active = (TABS.find((t) => t.key === tab)?.key ?? "posts") as ProfileTab;
  const { posts, hasMore } = getUserPosts({
    userId: user.id,
    viewerId: viewer?.id ?? "",
    tab: active,
  });

  return (
    <>
      <PageHeader
        title={user.name}
        subtitle={`${formatCount(user.post_count)} ${user.post_count === 1 ? "post" : "posts"}`}
        back
      />

      <div
        className="relative h-36 w-full sm:h-44"
        style={bannerStyle(user.handle)}
        aria-hidden
      >
        <div className="absolute inset-0 bg-gradient-to-t from-canvas/45 to-transparent" />
      </div>

      <div className="px-4 pb-4 sm:px-5">
        <div className="flex items-end justify-between gap-3">
          <div className="-mt-12 rounded-full ring-4 ring-canvas sm:-mt-14">
            <Avatar
              handle={user.handle}
              name={user.name}
              size={96}
              link={false}
              className="sm:size-[108px]!"
            />
          </div>

          <div className="flex items-center gap-2 pt-3">
            {isSelf ? (
              <Link
                href="/settings"
                className="rounded-full border border-line-strong px-4 py-2 text-[14.5px] font-semibold transition hover:bg-surface-2"
              >
                Edit profile
              </Link>
            ) : (
              <FollowButton
                userId={user.id}
                handle={user.handle}
                following={following}
                signedIn={!!viewer}
              />
            )}
          </div>
        </div>

        <div className="mt-3">
          <h2 className="flex items-center gap-1.5 text-[22px] font-semibold tracking-[-0.022em]">
            {user.name}
            {user.verified ? (
              <VerifiedBadge size={19} className="text-accent" />
            ) : null}
          </h2>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <span className="text-[15px] text-muted">@{user.handle}</span>
            {user.pronouns ? (
              <span className="text-[13.5px] text-faint">{user.pronouns}</span>
            ) : null}
            {followsYou ? (
              <span className="rounded-[5px] bg-surface-2 px-1.5 py-0.5 text-[11.5px] font-medium text-muted">
                Follows you
              </span>
            ) : null}
          </div>
        </div>

        {user.bio ? (
          <p className="prose-post mt-3 text-[15.5px]">{user.bio}</p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[14px] text-muted">
          {user.location ? (
            <span className="inline-flex items-center gap-1.5">
              <PinIcon size={16} className="text-faint" />
              {user.location}
            </span>
          ) : null}
          {user.website ? (
            <a
              href={user.website}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex items-center gap-1.5 text-accent hover:underline"
            >
              <LinkIcon size={16} />
              {prettyUrl(user.website)}
            </a>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <CalendarIcon size={16} className="text-faint" />
            Joined {formatJoined(user.created_at)}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-5">
          <Stat
            href={`/${user.handle}/following`}
            value={user.following_count}
            label="Following"
          />
          <Stat
            href={`/${user.handle}/followers`}
            value={user.follower_count}
            label={user.follower_count === 1 ? "Follower" : "Followers"}
          />
        </div>
      </div>

      <div className="sticky top-[3.35rem] z-20 border-y border-line bg-canvas/90 backdrop-blur">
        <Tabs
          current={`/${user.handle}?tab=${active}`}
          items={TABS.map((t) => ({
            href: `/${user.handle}?tab=${t.key}`,
            label: t.label,
          }))}
        />
      </div>

      <Feed
        key={active}
        initial={posts}
        hasMore={hasMore}
        source={`user:${user.id}:${active}`}
        viewerHandle={viewer?.handle ?? null}
        empty={{
          title:
            active === "likes"
              ? `@${user.handle} hasn’t liked anything yet`
              : active === "replies"
                ? `@${user.handle} hasn’t replied to anyone yet`
                : `@${user.handle} hasn’t posted yet`,
          body:
            isSelf && active === "posts"
              ? "Your first post is the hardest. Say something you'd want quoted."
              : "When they do, it will show up here.",
        }}
      />
    </>
  );
}
