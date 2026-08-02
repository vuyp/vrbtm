import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

const PULL_QUOTES = [
  {
    quote: "Say it exactly, or don’t say it at all.",
    attribution: "The one house rule",
  },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const pull = PULL_QUOTES[0];

  return (
    <div className="relative z-1 grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden border-r border-line lg:block">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(110% 90% at 8% 6%, rgba(255,91,52,.34) 0%, transparent 58%), radial-gradient(90% 80% at 92% 22%, rgba(120,60,255,.22) 0%, transparent 60%), radial-gradient(120% 120% at 60% 110%, rgba(255,140,60,.18) 0%, transparent 62%)",
          }}
        />
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(var(--ink) 1px, transparent 1px), linear-gradient(90deg, var(--ink) 1px, transparent 1px)",
            backgroundSize: "68px 68px",
          }}
        />

        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <Logo size={38} />

          <div className="max-w-lg">
            <p className="wordmark text-[clamp(2.75rem,4.4vw,4.25rem)] leading-[0.98]">
              Words, kept
              <br />
              <span className="text-accent">exactly</span> as written.
            </p>
            <p className="mt-6 max-w-md text-[16px] leading-relaxed text-muted">
              Verbatim is a text-first network. No autoplay, no algorithmic
              shouting — just people saying things worth quoting, and the
              conversations that follow.
            </p>
          </div>

          <figure className="max-w-md border-l-2 border-accent pl-5">
            <blockquote className="wordmark text-[22px] leading-snug">
              “{pull.quote}”
            </blockquote>
            <figcaption className="mt-2 text-[13.5px] text-muted">
              {pull.attribution}
            </figcaption>
          </figure>
        </div>
      </aside>

      {/* Form panel */}
      <main id="main" className="flex flex-col">
        <div className="flex items-center justify-between p-5">
          <Logo size={30} className="lg:hidden" />
          <span className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/home"
              className="rounded-full border border-line px-3.5 py-1.5 text-[13.5px] font-medium text-muted transition hover:border-line-strong hover:text-ink"
            >
              Browse first
            </Link>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 pb-16">
          <div className="w-full max-w-[26rem]">{children}</div>
        </div>
      </main>
    </div>
  );
}
