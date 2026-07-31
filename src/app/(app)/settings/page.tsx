import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getFollowedTopics, getModerationList } from "@/lib/queries";
import { logOutAction } from "@/lib/actions";
import { PageHeader, Tabs } from "@/components/PageHeader";
import { ProfileForm } from "@/components/ProfileForm";
import { ReadingSettings } from "@/components/ReadingSettings";
import { ModerationList } from "@/components/ModerationList";
import { DeleteAccount } from "@/components/DeleteAccount";
import { TopicFollowButton } from "@/components/TopicFollowButton";
import { Avatar, bannerStyle } from "@/components/Avatar";
import { formatCount, formatJoined } from "@/lib/format";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

const SECTIONS = [
  { key: "profile", label: "Profile" },
  { key: "reading", label: "Reading" },
  { key: "topics", label: "Topics" },
  { key: "privacy", label: "Privacy" },
  { key: "account", label: "Account" },
] as const;

type Section = (typeof SECTIONS)[number]["key"];

function Block({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-b border-line px-4 py-6 sm:px-5">
      <h2 className="text-lede font-semibold tracking-[-0.015em]">{title}</h2>
      {description ? (
        <p className="mt-1 mb-4 text-ui leading-relaxed text-muted">{description}</p>
      ) : (
        <div className="mb-4" />
      )}
      {children}
    </section>
  );
}

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const viewer = await currentUser();
  if (!viewer) redirect("/login?next=/settings");

  const { tab } = await searchParams;
  const section = (SECTIONS.find((s) => s.key === tab)?.key ?? "profile") as Section;

  const muted = section === "privacy" ? getModerationList(viewer.id, "muted") : [];
  const blocked = section === "privacy" ? getModerationList(viewer.id, "blocked") : [];
  const topics = section === "topics" ? getFollowedTopics(viewer.id, 60) : [];

  return (
    <>
      <PageHeader title="Settings" subtitle={`@${viewer.handle}`} back>
        <Tabs
          current={`/settings?tab=${section}`}
          items={SECTIONS.map((s) => ({
            href: `/settings?tab=${s.key}`,
            label: s.label,
          }))}
        />
      </PageHeader>

      {section === "profile" ? (
        <>
          <Block
            title="Your portrait"
            description="Verbatim generates a portrait and banner from your handle — no uploads, no broken images, and every profile stays legible."
          >
            <div className="overflow-hidden rounded-[16px] border border-line">
              <div className="h-24" style={bannerStyle(viewer.handle)} />
              <div className="flex items-center gap-3 px-4 pt-0 pb-4">
                <div className="-mt-8 rounded-full ring-4 ring-canvas">
                  <Avatar handle={viewer.handle} name={viewer.name} size={64} link={false} />
                </div>
                <div className="min-w-0 pt-2">
                  <p className="truncate text-body font-semibold">{viewer.name}</p>
                  <p className="truncate text-caption text-muted">
                    @{viewer.handle} · joined {formatJoined(viewer.created_at)}
                  </p>
                </div>
              </div>
            </div>
          </Block>

          <Block title="Profile" description="How you appear to everyone else.">
            <ProfileForm user={viewer} />
          </Block>
        </>
      ) : null}

      {section === "reading" ? (
        <Block
          title="How Verbatim reads"
          description="Every one of these is applied before the page paints, so nothing is ever seen changing. They live on this device."
        >
          <ReadingSettings />
        </Block>
      ) : null}

      {section === "topics" ? (
        <Block
          title="Topics you follow"
          description="Posts under these arrive in your Topics feed, whoever wrote them, and they nudge For you as well."
        >
          {topics.length === 0 ? (
            <p className="rounded-[14px] border border-dashed border-line px-4 py-6 text-center text-ui text-muted">
              You aren’t following any topics yet.{" "}
              <Link href="/explore" className="text-accent hover:underline">
                Find some on Explore
              </Link>
              .
            </p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {topics.map((t) => (
                <li
                  key={t.tag}
                  className="flex items-center gap-2 rounded-full border border-line bg-surface/60 py-1 pr-1 pl-3.5"
                >
                  <Link
                    href={`/tag/${encodeURIComponent(t.tag)}`}
                    className="text-ui font-medium hover:text-accent"
                  >
                    #{t.tag}
                  </Link>
                  <span className="tabular text-micro text-faint">
                    {formatCount(t.posts)}
                  </span>
                  <TopicFollowButton tag={t.tag} following signedIn size="sm" />
                </li>
              ))}
            </ul>
          )}
        </Block>
      ) : null}

      {section === "privacy" ? (
        <>
          <Block
            title="What’s public"
            description="Everything you post on Verbatim is public and always has been. Bookmarks are the one private surface — nobody can see what you save."
          >
            <div className="flex items-center justify-between gap-4 rounded-[14px] border border-line bg-surface px-4 py-3.5">
              <div>
                <p className="text-ui font-medium">Your public profile</p>
                <p className="text-meta text-muted">
                  Exactly what a signed-out reader sees.
                </p>
              </div>
              <Link
                href={`/${viewer.handle}`}
                className="shrink-0 rounded-full border border-line-strong px-4 py-2 text-ui font-semibold transition hover:bg-surface-2"
              >
                View
              </Link>
            </div>
          </Block>

          <Block
            title="Muted"
            description="Their posts leave your feeds and your notifications. They are never told, and you can still visit their profile."
          >
            <ModerationList users={muted} kind="muted" />
          </Block>

          <Block
            title="Blocked"
            description="A clean break in both directions: neither of you sees the other’s posts, and any follow between you was removed when you blocked them."
          >
            <ModerationList users={blocked} kind="blocked" />
          </Block>
        </>
      ) : null}

      {section === "account" ? (
        <>
          <Block title="Session" description="You are signed in on this device.">
            <form action={logOutAction}>
              <button
                type="submit"
                className="w-full rounded-[14px] border border-line-strong px-4 py-3 text-ui font-semibold transition hover:bg-surface-2"
              >
                Log out of @{viewer.handle}
              </button>
            </form>
          </Block>

          <Block
            title="Danger zone"
            description="Deleting an account removes it and everything attached to it. There is no undo."
          >
            <DeleteAccount handle={viewer.handle} />
          </Block>
        </>
      ) : null}

      <div className="px-4 py-10 text-center sm:px-5">
        <p className="wordmark text-[22px] text-faint">Verbatim</p>
        <p className="mt-1 text-meta text-faint">Say it exactly.</p>
      </div>
    </>
  );
}
