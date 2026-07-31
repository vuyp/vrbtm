import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getFeed, getPublicStats, getTrends } from "@/lib/queries";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Avatar } from "@/components/Avatar";
import { RichText } from "@/components/RichText";
import { RelativeTime } from "@/components/RelativeTime";
import { Sparkline } from "@/components/Sparkline";
import { formatCount } from "@/lib/format";
import type { FeedPost } from "@/lib/types";
import {
  BookmarkIcon,
  HashIcon,
  HeartIcon,
  HistoryIcon,
  PollIcon,
  ReplyIcon,
  RepostIcon,
  SlidersIcon,
  ThreadIcon,
  UsersIcon,
  VerifiedBadge,
} from "@/components/Icons";

export const dynamic = "force-dynamic";

const PRINCIPLES = [
  {
    glyph: "¶",
    title: "Text first, always",
    body: "No autoplay, no infinite video, no engagement slot machine. Five hundred characters and whatever you can do with them.",
  },
  {
    glyph: "“",
    title: "Quote, don’t distort",
    body: "A quote carries the original alongside your reply — in full, unedited, one tap from its author. Context travels with the words.",
  },
  {
    glyph: "§",
    title: "A feed you can read",
    body: "Chronological when you want it, thoughtfully ranked when you don’t, and always honest about which one you’re looking at.",
  },
];

const CAPABILITIES: {
  icon: React.ReactNode;
  title: string;
  body: string;
}[] = [
  {
    icon: <ThreadIcon size={19} />,
    title: "Threads, written in one sitting",
    body: "Keep going past the limit without posting into a void. Every part is numbered, chained and published together.",
  },
  {
    icon: <PollIcon size={19} />,
    title: "Polls",
    body: "Ask a real question. Up to four choices, a deadline you set, and results that reveal themselves the moment you answer.",
  },
  {
    icon: <HistoryIcon size={19} />,
    title: "Edits that keep the receipts",
    body: "Fix a typo within a day. The wording you replaced stays readable to everyone, because the replies underneath were answering something.",
  },
  {
    icon: <HashIcon size={19} />,
    title: "Follow subjects, not just people",
    body: "Follow a topic and everything written under it reaches you, whoever wrote it — with a sparkline that says whether it's arriving or leaving.",
  },
  {
    icon: <UsersIcon size={19} />,
    title: "Decide who can reply",
    body: "Everyone, the people you follow, or only the people you named. Set per post, and enforced on the server rather than merely drawn.",
  },
  {
    icon: <SlidersIcon size={19} />,
    title: "Read it your way",
    body: "Five accents, two densities, four text sizes, a serif reading mode and a motion switch — all resolved before the page paints.",
  },
];

/** A read-only rendering of a real post, used as the hero specimen. */
function Specimen({ post, tilt }: { post: FeedPost; tilt: string }) {
  return (
    <article
      className="w-full rounded-[20px] border border-line bg-surface/85 p-4 shadow-pop backdrop-blur transition-transform duration-500 hover:rotate-0!"
      style={{ transform: tilt }}
    >
      <div className="flex gap-3">
        <Avatar handle={post.author.handle} name={post.author.name} size={40} link={false} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 text-caption">
            <span className="truncate font-semibold">{post.author.name}</span>
            {post.author.verified ? (
              <VerifiedBadge size={14} className="text-accent" />
            ) : null}
            <span className="truncate text-muted">@{post.author.handle}</span>
            <span className="text-faint">·</span>
            <RelativeTime ts={post.created_at} className="shrink-0 text-muted" />
          </div>
          <RichText body={post.body} className="mt-1 text-ui" />
          <div className="mt-2.5 flex items-center gap-6 text-muted">
            <span className="flex items-center gap-1.5 text-meta">
              <ReplyIcon size={16} />
              {formatCount(post.reply_count)}
            </span>
            <span className="flex items-center gap-1.5 text-meta">
              <RepostIcon size={16} />
              {formatCount(post.repost_count)}
            </span>
            <span className="flex items-center gap-1.5 text-meta">
              <HeartIcon size={16} />
              {formatCount(post.like_count)}
            </span>
            <BookmarkIcon size={16} />
          </div>
        </div>
      </div>
    </article>
  );
}

export default async function LandingPage() {
  if (await currentUser()) redirect("/home");

  const stats = getPublicStats();
  const trends = getTrends(7);
  const { posts } = getFeed({ viewerId: "", mode: "for-you", limit: 3 });

  return (
    <div className="relative z-1">
      <header className="glass sticky top-0 z-50 border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-3">
          <Logo size={32} />
          <nav className="ml-auto hidden items-center gap-1 sm:flex">
            <Link
              href="/home"
              className="rounded-full px-3.5 py-2 text-ui text-muted transition hover:bg-surface-2 hover:text-ink"
            >
              Read the feed
            </Link>
            <Link
              href="/explore"
              className="rounded-full px-3.5 py-2 text-ui text-muted transition hover:bg-surface-2 hover:text-ink"
            >
              Explore
            </Link>
          </nav>
          <ThemeToggle className="ml-auto sm:ml-0" />
          <Link
            href="/login"
            className="hidden rounded-full border border-line px-4 py-2 text-ui font-semibold transition hover:bg-surface-2 sm:block"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-full bg-accent px-4 py-2 text-ui font-semibold text-on-accent transition hover:brightness-110"
          >
            Join
          </Link>
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <section id="main" className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(70% 60% at 15% -10%, var(--accent-soft) 0%, transparent 60%), radial-gradient(60% 50% at 95% 10%, var(--accent-glow) 0%, transparent 62%)",
          }}
        />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pt-16 pb-20 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:pt-24 lg:pb-28">
          <div className="animate-fade-up">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1.5 text-meta text-muted">
              <span className="size-1.5 rounded-full bg-accent" />
              {formatCount(stats.posts)} posts · {formatCount(stats.people)} voices ·{" "}
              {formatCount(stats.topics)} topics
            </p>

            <h1 className="wordmark text-[clamp(3rem,7.5vw,5.75rem)] leading-[0.94]">
              Say it
              <br />
              <span className="text-accent">exactly.</span>
            </h1>

            <p className="mt-6 max-w-lg text-lede leading-relaxed text-muted">
              Verbatim is a text-first social platform for people who choose
              their words carefully — and for everyone who’d rather read them
              than scroll past them.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="rounded-full bg-accent px-6 py-3 text-body font-semibold text-on-accent transition hover:brightness-110 active:scale-[.98]"
              >
                Claim your handle
              </Link>
              <Link
                href="/home"
                className="rounded-full border border-line-strong px-6 py-3 text-body font-semibold transition hover:bg-surface-2"
              >
                Read without an account
              </Link>
            </div>

            <p className="mt-4 text-caption text-faint">
              Free, public, and readable by anyone.
            </p>
          </div>

          {posts.length > 0 ? (
            <div className="animate-fade-up flex flex-col gap-3.5 [animation-delay:120ms]">
              {posts.slice(0, 3).map((post, i) => (
                <Specimen
                  key={post.id}
                  post={post}
                  tilt={
                    ["rotate(-1.4deg)", "rotate(.9deg) translateX(4%)", "rotate(-.4deg)"][
                      i
                    ] ?? "none"
                  }
                />
              ))}
            </div>
          ) : null}
        </div>
      </section>

      {/* ── Principles ─────────────────────────────────────────────────────── */}
      <section id="principles" className="border-y border-line bg-surface/40">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:grid-cols-3">
          {PRINCIPLES.map((p) => (
            <div key={p.title}>
              <span
                aria-hidden
                className="wordmark grid size-11 place-items-center rounded-[13px] border border-line bg-canvas text-[24px] leading-none text-accent"
              >
                {p.glyph}
              </span>
              <h2 className="mt-4 text-title font-semibold tracking-[-0.016em]">
                {p.title}
              </h2>
              <p className="mt-2 text-ui leading-relaxed text-muted">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── What it can do ─────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="wordmark text-[34px] leading-tight">
          Everything a sentence deserves
        </h2>
        <p className="mt-2 max-w-xl text-ui leading-relaxed text-muted">
          Small surface, carefully built. Nothing here exists to make you stay
          longer than you meant to.
        </p>
        <ul className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((c) => (
            <li key={c.title}>
              <span
                aria-hidden
                className="grid size-10 place-items-center rounded-[12px] border border-line bg-surface text-accent"
              >
                {c.icon}
              </span>
              <h3 className="mt-3 text-body font-semibold tracking-[-0.012em]">
                {c.title}
              </h3>
              <p className="mt-1.5 text-ui leading-relaxed text-muted">{c.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Trending ───────────────────────────────────────────────────────── */}
      {trends.length > 0 ? (
        <section className="border-t border-line bg-surface/40">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <h2 className="wordmark text-[34px] leading-tight">
              Being discussed right now
            </h2>
            <ul className="mt-6 flex flex-wrap gap-2.5">
              {trends.map((t) => (
                <li key={t.tag}>
                  <Link
                    href={`/tag/${encodeURIComponent(t.tag)}`}
                    className="group inline-flex items-center gap-3 rounded-full border border-line bg-canvas px-4 py-2.5 transition-all hover:-translate-y-px hover:border-accent-line"
                  >
                    <span className="text-ui font-medium group-hover:text-accent">
                      #{t.tag}
                    </span>
                    <span className="tabular text-meta text-faint">
                      {formatCount(t.posts)}
                    </span>
                    <Sparkline values={t.spark ?? []} width={40} height={18} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* ── Closing ────────────────────────────────────────────────────────── */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-20 text-center">
          <p className="wordmark text-[clamp(2rem,4.5vw,3.5rem)] leading-tight">
            Twenty seconds to a handle.
            <br />
            <span className="text-muted">A lifetime to earn a following.</span>
          </p>
          <Link
            href="/signup"
            className="mt-8 inline-block rounded-full bg-accent px-7 py-3.5 text-lede font-semibold text-on-accent transition hover:brightness-110 active:scale-[.98]"
          >
            Create your account
          </Link>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-caption text-muted sm:flex-row">
          <Logo size={26} />
          <nav className="flex gap-5">
            <Link href="/explore" className="hover:text-ink">
              Explore
            </Link>
            <Link href="/about" className="hover:text-ink">
              About
            </Link>
            <Link href="/login" className="hover:text-ink">
              Sign in
            </Link>
          </nav>
          <p className="text-faint">Say it exactly.</p>
        </div>
      </footer>
    </div>
  );
}
