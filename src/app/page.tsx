import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getFeed, getPublicStats, getTrends } from "@/lib/queries";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Avatar } from "@/components/Avatar";
import { RichText } from "@/components/RichText";
import { RelativeTime } from "@/components/RelativeTime";
import { formatCount } from "@/lib/format";
import type { FeedPost } from "@/lib/types";
import {
  CompassIcon,
  HeartIcon,
  KeyboardIcon,
  QuoteIcon,
  ReplyIcon,
  RepostIcon,
  VerifiedBadge,
} from "@/components/Icons";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    icon: QuoteIcon,
    title: "Quotes carry their context",
    body: "A quote post renders the original inside it — author, timestamp and all. You can add to someone’s words; you can’t quietly rewrite them.",
  },
  {
    icon: CompassIcon,
    title: "Two feeds, plainly labelled",
    body: "Following is strictly chronological. For you ranks by engagement with a time decay. The tab you’re on tells you which one you’re reading.",
  },
  {
    icon: KeyboardIcon,
    title: "Built for the keyboard",
    body: "J and K move through the feed, N writes, ⌘K opens the command palette. You can run the whole product without touching the mouse.",
  },
];

/** A read-only rendering of a real post, shown as the product preview. */
function PreviewRow({ post }: { post: FeedPost }) {
  return (
    <article className="flex gap-3 px-4 py-3.5">
      <Avatar handle={post.author.handle} name={post.author.name} size={38} link={false} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-ui">
          <span className="truncate font-semibold">{post.author.name}</span>
          {post.author.verified ? (
            <VerifiedBadge size={14} className="shrink-0 text-verified" />
          ) : null}
          <span className="truncate text-muted">@{post.author.handle}</span>
          <span className="text-faint">·</span>
          <RelativeTime ts={post.created_at} className="shrink-0 text-muted" />
        </div>
        <RichText body={post.body} className="mt-1 text-body" />
        <div className="mt-2 flex items-center gap-7 text-meta text-faint">
          <span className="flex items-center gap-1.5">
            <ReplyIcon size={16} />
            {formatCount(post.reply_count)}
          </span>
          <span className="flex items-center gap-1.5">
            <RepostIcon size={16} />
            {formatCount(post.repost_count)}
          </span>
          <span className="flex items-center gap-1.5">
            <HeartIcon size={16} />
            {formatCount(post.like_count)}
          </span>
        </div>
      </div>
    </article>
  );
}

export default async function LandingPage() {
  if (await currentUser()) redirect("/home");

  const stats = getPublicStats();
  const trends = getTrends(8);
  const { posts } = getFeed({ viewerId: "", mode: "for-you", limit: 3 });

  return (
    <div>
      <header className="glass sticky top-0 z-50 border-b border-line">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-5">
          <Logo size={28} />
          <nav className="ml-6 hidden items-center gap-1 sm:flex">
            <Link href="/home" className="btn btn-ghost btn-sm">
              Feed
            </Link>
            <Link href="/explore" className="btn btn-ghost btn-sm">
              Explore
            </Link>
            <Link href="/about" className="btn btn-ghost btn-sm">
              About
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className="btn btn-secondary btn-sm hidden sm:flex">
              Sign in
            </Link>
            <Link href="/signup" className="btn btn-primary btn-sm">
              Create account
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <section id="main" className="mx-auto max-w-6xl px-5 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid gap-12 lg:grid-cols-[1fr_minmax(0,26rem)] lg:items-center lg:gap-16">
          <div>
            <h1 className="max-w-2xl text-[clamp(2.5rem,5.4vw,3.75rem)] leading-[1.04] font-semibold tracking-[-0.035em]">
              Social media for people who write.
            </h1>

            <p className="mt-5 max-w-xl text-lede leading-relaxed text-muted">
              Verbatim is a text-first network. Five hundred characters,
              threaded conversations, quotes that carry their original, and a
              feed that is honest about how it was ordered.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/signup" className="btn btn-primary btn-lg">
                Create your account
              </Link>
              <Link href="/home" className="btn btn-secondary btn-lg">
                Read without an account
              </Link>
            </div>

            <p className="mt-8 text-ui text-faint">
              <span className="tabular font-medium text-muted">
                {formatCount(stats.posts)}
              </span>{" "}
              posts from{" "}
              <span className="tabular font-medium text-muted">
                {formatCount(stats.people)}
              </span>{" "}
              people across{" "}
              <span className="tabular font-medium text-muted">
                {formatCount(stats.topics)}
              </span>{" "}
              topics.
            </p>
          </div>

          {posts.length > 0 ? (
            <div className="card overflow-hidden shadow-card">
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                <span className="text-ui font-semibold">For you</span>
                <span className="text-meta text-faint">Live from Verbatim</span>
              </div>
              <div className="divide-y divide-line">
                {posts.slice(0, 3).map((post) => (
                  <PreviewRow key={post.id} post={post} />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* ── What it does ───────────────────────────────────────────────────── */}
      <section className="border-y border-line bg-surface/50">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title}>
              <span
                aria-hidden
                className="grid size-9 place-items-center rounded-[10px] border border-line bg-canvas text-accent"
              >
                <Icon size={19} />
              </span>
              <h2 className="mt-3.5 text-body font-semibold tracking-[-0.012em]">
                {title}
              </h2>
              <p className="mt-1.5 text-ui leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Trending ───────────────────────────────────────────────────────── */}
      {trends.length > 0 ? (
        <section className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="text-title font-semibold tracking-[-0.02em]">
            Being discussed right now
          </h2>
          <ul className="mt-5 flex flex-wrap gap-2">
            {trends.map((t) => (
              <li key={t.tag}>
                <Link
                  href={`/tag/${encodeURIComponent(t.tag)}`}
                  className="inline-flex items-baseline gap-2.5 rounded-full border border-line px-3.5 py-2 transition-colors hover:border-line-strong hover:bg-surface-2"
                >
                  <span className="text-ui font-medium">#{t.tag}</span>
                  <span className="tabular text-meta text-faint">
                    {formatCount(t.posts)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* ── Closing ────────────────────────────────────────────────────────── */}
      <section className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-16 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-headline font-semibold tracking-[-0.024em]">
              Pick a handle and start writing.
            </p>
            <p className="mt-1.5 text-ui text-muted">
              Free, public, and readable by anyone.
            </p>
          </div>
          <Link href="/signup" className="btn btn-primary btn-lg">
            Create your account
          </Link>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-ui text-muted sm:flex-row">
          <Logo size={24} />
          <nav className="flex flex-wrap justify-center gap-5">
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
          <p className="text-meta text-faint">© {new Date().getFullYear()} Verbatim</p>
        </div>
      </footer>
    </div>
  );
}
