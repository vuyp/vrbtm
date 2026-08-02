import Link from "next/link";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getPublicStats } from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { formatCount } from "@/lib/format";

export const metadata: Metadata = {
  title: "About",
  description: "What Verbatim is, and the rules it runs on.",
};
export const dynamic = "force-dynamic";

const RULES = [
  {
    title: "500 characters a post",
    body: "Long enough for a real thought, short enough that you have to choose. Links always count as 23, so sharing one never eats your argument.",
  },
  {
    title: "Quotes carry their context",
    body: "A quote post renders the original inside it — author, timestamp and all. You can add to someone’s words. You can’t quietly rewrite them.",
  },
  {
    title: "Two feeds, plainly labelled",
    body: "Following is strictly chronological. For you ranks by engagement with a time decay and a weighting toward accounts you already follow. Nothing else is happening behind the curtain.",
  },
  {
    title: "Everything is public",
    body: "Posts, replies, likes and follows are visible to anyone, signed in or not. Bookmarks are the one private surface — they’re yours alone.",
  },
  {
    title: "No ads, no ranking for outrage",
    body: "Nothing is boosted because it upset people, and nothing is inserted into your feed by someone who paid for it.",
  },
];

export default async function AboutPage() {
  const viewer = await currentUser();
  const stats = getPublicStats();

  return (
    <>
      <PageHeader title="About" back />

      <div className="px-4 py-8 sm:px-6">
        <h2 className="max-w-md text-display font-semibold tracking-[-0.03em]">
          A social network built for reading.
        </h2>
        <p className="mt-4 max-w-lg text-lede text-muted">
          Verbatim is text-first: no autoplay, no infinite video, no engagement
          slot machine. Five hundred characters, threaded conversations, and a
          feed that tells you how it was ordered.
        </p>

        <dl className="mt-8 grid grid-cols-3 gap-2.5">
          {[
            { label: "People", value: stats.people },
            { label: "Posts", value: stats.posts },
            { label: "Topics", value: stats.topics },
          ].map((s) => (
            <div key={s.label} className="card px-4 py-3.5">
              <dt className="text-meta tracking-[0.06em] text-muted uppercase">
                {s.label}
              </dt>
              <dd className="tabular mt-1 text-headline font-semibold tracking-[-0.02em]">
                {formatCount(s.value)}
              </dd>
            </div>
          ))}
        </dl>

        <h3
          id="principles"
          className="mt-12 scroll-mt-20 text-title font-semibold tracking-[-0.02em]"
        >
          How it works
        </h3>
        <ol className="mt-4 flex flex-col divide-y divide-line border-y border-line">
          {RULES.map((r) => (
            <li key={r.title} className="py-4">
              <h4 className="text-body font-semibold tracking-[-0.01em]">
                {r.title}
              </h4>
              <p className="mt-1 max-w-xl text-ui leading-relaxed text-muted">
                {r.body}
              </p>
            </li>
          ))}
        </ol>

        {viewer ? null : (
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link href="/signup" className="btn btn-primary btn-lg">
              Create an account
            </Link>
            <Link href="/home" className="btn btn-secondary btn-lg">
              Read the feed
            </Link>
          </div>
        )}
      </div>

      <div className="h-12" />
    </>
  );
}
