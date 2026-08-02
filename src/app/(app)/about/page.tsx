import Link from "next/link";
import type { Metadata } from "next";
import { getPublicStats } from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { formatCount } from "@/lib/format";

export const metadata: Metadata = {
  title: "About",
  description: "Why Verbatim exists, and the rules it runs on.",
};
export const dynamic = "force-dynamic";

const RULES = [
  {
    title: "500 characters",
    body: "Long enough for a real thought, short enough that you have to choose. Links always count as 23, so sharing never eats your argument.",
  },
  {
    title: "Quotes carry context",
    body: "A quote post always renders the original inside it — author, timestamp and all. You can add to someone’s words; you can’t quietly rewrite them.",
  },
  {
    title: "Four feeds, plainly labelled",
    body: "“Following” is strictly chronological. “Topics” is everything written under the subjects you follow. “Latest” is everything. “For you” ranks by engagement with a time decay and a nudge toward the accounts and topics you already chose. Nothing else is happening behind the curtain.",
  },
  {
    title: "Edits keep the old wording",
    body: "A post can be revised for 24 hours. Every version it had before stays readable to anyone who asks — the replies underneath were answering something, and that something doesn’t get to disappear.",
  },
  {
    title: "You choose who can reply",
    body: "Everyone, the people you follow, or only the people you named in the post. The rule is enforced when the reply is written, not merely drawn on the button.",
  },
  {
    title: "Muting is quiet, blocking is mutual",
    body: "A mute takes someone out of your feeds and notifications without telling them. A block cuts both ways and removes any follow between you. Both are undoable from Settings.",
  },
  {
    title: "Everything is public",
    body: "Posts, replies, likes and follows are visible to anyone. Bookmarks are the one private surface — they’re yours alone.",
  },
  {
    title: "Portraits, not uploads",
    body: "Every avatar and banner is generated from your handle. Nobody has to pick a photo, and no profile is ever a broken image.",
  },
];

export default function AboutPage() {
  const stats = getPublicStats();

  return (
    <>
      <PageHeader title="About Verbatim" back />

      <div className="px-5 py-10 sm:px-8">
        <p className="wordmark text-[clamp(2.25rem,6vw,3.25rem)] leading-[1.02]">
          Words, kept exactly
          <br />
          <span className="text-accent">as written.</span>
        </p>

        <p className="mt-6 text-lede leading-relaxed text-muted">
          Verbatim is a text-first social platform. It exists because the
          conversations worth having are made of sentences, and most networks
          have quietly stopped being places where sentences do well.
        </p>

        <dl className="mt-8 grid grid-cols-3 gap-3">
          {[
            { label: "Voices", value: stats.people },
            { label: "Posts", value: stats.posts },
            { label: "Topics", value: stats.topics },
          ].map((s: { label: string; value: number }) => (
            <div
              key={s.label}
              className="rounded-[16px] border border-line bg-surface/60 px-4 py-4"
            >
              <dt className="text-meta tracking-wide text-muted uppercase">
                {s.label}
              </dt>
              <dd className="wordmark tabular mt-1 text-[30px] leading-none">
                {formatCount(s.value)}
              </dd>
            </div>
          ))}
        </dl>

        <h2
          id="principles"
          className="mt-12 scroll-mt-20 text-[20px] font-semibold tracking-[-0.018em]"
        >
          How it works
        </h2>
        <ol className="mt-4 flex flex-col gap-5">
          {RULES.map((r, i) => (
            <li key={r.title} className="flex gap-4">
              <span className="wordmark tabular w-7 shrink-0 pt-0.5 text-title text-accent">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="text-lede font-semibold tracking-[-0.012em]">
                  {r.title}
                </h3>
                <p className="mt-1 text-ui leading-relaxed text-muted">{r.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-12 rounded-[18px] border border-accent-line bg-accent-soft px-5 py-6">
          <p className="wordmark text-[26px] leading-snug">
            Say it exactly, or don’t say it at all.
          </p>
          <p className="mt-2 text-ui text-muted">
            The one house rule. Everything else is just software.
          </p>
          <Link
            href="/signup"
            className="mt-5 inline-block rounded-full bg-accent px-5 py-2.5 text-ui font-semibold text-on-accent transition hover:brightness-110"
          >
            Claim your handle
          </Link>
        </div>
      </div>
    </>
  );
}
