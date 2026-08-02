/**
 * Shown while a server-rendered page is in flight. The shapes match the real
 * post row closely enough that the switch reads as content arriving rather than
 * the layout being rebuilt.
 */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="glass sticky top-0 z-30 flex h-[var(--header-h)] items-center border-b border-line px-4 sm:px-5">
        <div className="skeleton h-4 w-28" />
      </div>

      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="flex gap-3 border-b border-line px-4 py-4 sm:px-5"
          style={{ opacity: 1 - i * 0.13 }}
        >
          <div className="skeleton size-10 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            <div className="skeleton h-3.5 w-40" />
            <div className="skeleton mt-2.5 h-3 w-full" />
            <div className="skeleton mt-1.5 h-3 w-[88%]" />
            <div className="skeleton mt-1.5 h-3 w-[54%]" />
            <div className="mt-4 flex gap-10">
              <div className="skeleton h-3 w-8" />
              <div className="skeleton h-3 w-8" />
              <div className="skeleton h-3 w-8" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
