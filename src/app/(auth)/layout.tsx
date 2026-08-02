import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CompassIcon, KeyboardIcon, QuoteIcon } from "@/components/Icons";

const POINTS = [
  {
    icon: QuoteIcon,
    title: "Quotes carry their context",
    body: "The original travels with the reply, in full.",
  },
  {
    icon: CompassIcon,
    title: "Two feeds, plainly labelled",
    body: "Chronological when you want it, ranked when you don’t.",
  },
  {
    icon: KeyboardIcon,
    title: "Built for the keyboard",
    body: "Read, write and navigate without the mouse.",
  },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2 xl:grid-cols-[1.1fr_1fr]">
      {/* Brand panel */}
      <aside className="hidden border-r border-line bg-surface/60 lg:block">
        <div className="flex h-full flex-col justify-between p-10 xl:p-14">
          <Logo size={30} />

          <div className="max-w-md">
            <p className="text-[clamp(2rem,3.2vw,2.75rem)] leading-[1.06] font-semibold tracking-[-0.032em]">
              Social media for people who write.
            </p>
            <p className="mt-4 text-lede leading-relaxed text-muted">
              Five hundred characters, threaded conversations, and a feed that is
              honest about how it was ordered.
            </p>

            <ul className="mt-10 flex flex-col gap-5">
              {POINTS.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-3.5">
                  <span
                    aria-hidden
                    className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-[9px] border border-line bg-canvas text-accent"
                  >
                    <Icon size={17} />
                  </span>
                  <span>
                    <span className="block text-ui font-semibold">{title}</span>
                    <span className="block text-ui text-muted">{body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-meta text-faint">© {new Date().getFullYear()} Verbatim</p>
        </div>
      </aside>

      {/* Form panel */}
      <main id="main" className="flex flex-col">
        <div className="flex items-center justify-between p-5">
          <Logo size={28} className="lg:hidden" />
          <span className="hidden lg:block" />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/home" className="btn btn-ghost btn-sm">
              Browse first
            </Link>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 pb-16">
          <div className="w-full max-w-[25rem]">{children}</div>
        </div>
      </main>
    </div>
  );
}
