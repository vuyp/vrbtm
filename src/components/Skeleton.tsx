/**
 * Loading placeholders.
 *
 * These mirror the real rows they stand in for — same avatar size, same line
 * rhythm — so the page doesn't reflow when the content lands. A skeleton that
 * doesn't match its content is just a different kind of flicker.
 */

export function PostSkeleton() {
  return (
    <div className="flex gap-3 border-b border-line px-[var(--row-x)] py-[var(--row-y)] sm:px-5">
      <div className="skeleton size-[var(--avatar)] shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-2 pt-1">
        <div className="skeleton h-3 w-40" />
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-3 w-[82%]" />
        <div className="flex gap-6 pt-1.5">
          <div className="skeleton h-3 w-8" />
          <div className="skeleton h-3 w-8" />
          <div className="skeleton h-3 w-8" />
        </div>
      </div>
    </div>
  );
}

export function UserSkeleton() {
  return (
    <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
      <div className="skeleton size-11 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="skeleton h-3 w-32" />
        <div className="skeleton h-3 w-24" />
      </div>
      <div className="skeleton h-8 w-20 rounded-full" />
    </div>
  );
}

export function FeedSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <PostSkeleton key={i} />
      ))}
    </div>
  );
}
