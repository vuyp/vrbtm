import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="relative z-1 flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Logo size={34} />
      <p className="wordmark mt-10 text-[clamp(4rem,14vw,9rem)] leading-none text-accent">
        404
      </p>
      <h1 className="mt-2 text-[21px] font-semibold tracking-[-0.02em]">
        Nothing was said here.
      </h1>
      <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-muted">
        The page, post or handle you were looking for doesn’t exist — or it was
        deleted by whoever wrote it.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/home"
          className="rounded-full bg-accent px-5 py-2.5 text-[14.5px] font-semibold text-on-accent transition hover:brightness-110"
        >
          Back to the feed
        </Link>
        <Link
          href="/explore"
          className="rounded-full border border-line-strong px-5 py-2.5 text-[14.5px] font-semibold transition hover:bg-surface-2"
        >
          Explore
        </Link>
      </div>
    </div>
  );
}
