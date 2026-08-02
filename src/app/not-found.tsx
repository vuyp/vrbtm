import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Logo size={30} />
      <p className="tabular mt-12 text-meta font-semibold tracking-[0.1em] text-faint uppercase">
        Error 404
      </p>
      <h1 className="mt-2 text-display font-semibold tracking-[-0.028em]">
        This page doesn’t exist
      </h1>
      <p className="mt-2.5 max-w-sm text-body leading-relaxed text-muted">
        The page, post or handle you were looking for isn’t here — it may have
        been deleted by whoever wrote it.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/home" className="btn btn-primary">
          Back to the feed
        </Link>
        <Link href="/explore" className="btn btn-secondary">
          Explore
        </Link>
      </div>
    </div>
  );
}
