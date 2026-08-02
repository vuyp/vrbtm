import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { logOutAction } from "@/lib/actions";
import { PageHeader } from "@/components/PageHeader";
import { ProfileForm } from "@/components/ProfileForm";
import { ThemeChoice } from "@/components/ThemeToggle";
import { Avatar } from "@/components/Avatar";
import { formatCount, formatJoined } from "@/lib/format";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

function Section({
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
        <p className="mt-1 text-ui text-muted">{description}</p>
      ) : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Row({
  title,
  description,
  children,
}: {
  title: string;
  description: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="card flex items-center justify-between gap-4 px-4 py-3.5">
      <div className="min-w-0">
        <p className="text-ui font-medium">{title}</p>
        <p className="text-meta text-muted">{description}</p>
      </div>
      {children}
    </div>
  );
}

export default async function SettingsPage() {
  const viewer = await currentUser();
  if (!viewer) redirect("/login?next=/settings");

  return (
    <>
      <PageHeader title="Settings" back />

      <div className="flex items-center gap-3 border-b border-line px-4 py-4 sm:px-5">
        <Avatar handle={viewer.handle} name={viewer.name} size={48} link={false} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-body font-semibold">{viewer.name}</p>
          <p className="truncate text-caption text-muted">
            @{viewer.handle} · {formatCount(viewer.post_count)}{" "}
            {viewer.post_count === 1 ? "post" : "posts"} · joined{" "}
            {formatJoined(viewer.created_at)}
          </p>
        </div>
        <Link href={`/${viewer.handle}`} className="btn btn-secondary btn-sm">
          View profile
        </Link>
      </div>

      <Section title="Profile" description="How you appear to everyone else.">
        <ProfileForm user={viewer} />
      </Section>

      <Section title="Appearance">
        <Row
          title="Theme"
          description={
            <>
              Follows your system by default. Press{" "}
              <kbd className="rounded border border-line px-1 py-0.5 text-micro">T</kbd>{" "}
              anywhere to switch.
            </>
          }
        >
          <ThemeChoice />
        </Row>
      </Section>

      <Section title="Account">
        <div className="flex flex-col gap-3">
          <Row
            title="Visibility"
            description="Posts, replies, likes and follows are public. Bookmarks are private."
          >
            <span className="shrink-0 rounded-full border border-line px-2.5 py-1 text-meta font-medium text-muted">
              Public
            </span>
          </Row>

          <form action={logOutAction}>
            <button
              type="submit"
              className="btn w-full border border-rose/30 bg-rose-soft text-rose hover:bg-rose/15"
            >
              Log out of @{viewer.handle}
            </button>
          </form>
        </div>
      </Section>

      <div className="h-16" />
    </>
  );
}
