import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { logOutAction } from "@/lib/actions";
import { PageHeader } from "@/components/PageHeader";
import { ProfileForm } from "@/components/ProfileForm";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Avatar, bannerStyle } from "@/components/Avatar";
import { formatJoined } from "@/lib/format";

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
      <h2 className="text-[16.5px] font-semibold tracking-[-0.015em]">{title}</h2>
      {description ? (
        <p className="mt-1 mb-4 text-[14px] leading-relaxed text-muted">{description}</p>
      ) : (
        <div className="mb-4" />
      )}
      {children}
    </section>
  );
}

export default async function SettingsPage() {
  const viewer = await currentUser();
  if (!viewer) redirect("/login?next=/settings");

  return (
    <>
      <PageHeader title="Settings" subtitle={`@${viewer.handle}`} back />

      <Section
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
              <p className="truncate text-[15px] font-semibold">{viewer.name}</p>
              <p className="truncate text-[13.5px] text-muted">
                @{viewer.handle} · joined {formatJoined(viewer.created_at)}
              </p>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Profile" description="How you appear to everyone else.">
        <ProfileForm user={viewer} />
      </Section>

      <Section title="Appearance" description="Ink on black, or ink on paper.">
        <div className="flex items-center justify-between gap-4 rounded-[14px] border border-line bg-surface px-4 py-3.5">
          <div>
            <p className="text-[14.5px] font-medium">Theme</p>
            <p className="text-[13px] text-muted">
              Follows your system by default. Press{" "}
              <kbd className="rounded border border-line bg-surface-2 px-1 py-0.5 text-[11.5px]">
                T
              </kbd>{" "}
              anywhere to flip it.
            </p>
          </div>
          <ThemeToggle />
        </div>
      </Section>

      <Section title="Account" description="Session and sign-out.">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4 rounded-[14px] border border-line bg-surface px-4 py-3.5">
            <div>
              <p className="text-[14.5px] font-medium">Public profile</p>
              <p className="text-[13px] text-muted">
                Everything you post on Verbatim is public.
              </p>
            </div>
            <Link
              href={`/${viewer.handle}`}
              className="shrink-0 rounded-full border border-line-strong px-4 py-2 text-[14px] font-semibold transition hover:bg-surface-2"
            >
              View
            </Link>
          </div>

          <form action={logOutAction}>
            <button
              type="submit"
              className="w-full rounded-[14px] border border-rose/30 bg-rose-soft px-4 py-3 text-[14.5px] font-semibold text-rose transition hover:bg-rose/15"
            >
              Log out of @{viewer.handle}
            </button>
          </form>
        </div>
      </Section>

      <div className="px-4 py-10 text-center sm:px-5">
        <p className="wordmark text-[22px] text-faint">Verbatim</p>
        <p className="mt-1 text-[13px] text-faint">Say it exactly.</p>
      </div>
    </>
  );
}
