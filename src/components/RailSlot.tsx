import type { ReactNode } from "react";

/**
 * The right-hand column. It is always present on wide screens — a rail that
 * disappears on some routes left a 350px hole beside the feed. Which panels
 * belong on a given route is decided inside `RightRail`.
 */
export function RailSlot({ children }: { children: ReactNode }) {
  return (
    <aside className="hidden shrink-0 pl-6 lg:block lg:w-[290px] xl:w-[340px]">
      <div className="sticky top-0 max-h-dvh overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
    </aside>
  );
}
