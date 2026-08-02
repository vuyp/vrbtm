"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Explore and Search are discovery surfaces in their own right — showing the
 * trends-and-suggestions rail beside them says everything twice. The rail is
 * still rendered on the server; this only decides whether it belongs here.
 */
const WITHOUT_RAIL = ["/explore", "/search", "/welcome", "/settings"];

export function RailSlot({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hidden = WITHOUT_RAIL.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  // The column keeps its width either way, so the centre column never jumps
  // sideways as you move between Home and Explore.
  return (
    <aside className="hidden shrink-0 pl-6 lg:block lg:w-[296px] xl:w-[352px]">
      {hidden ? null : (
        <div className="sticky top-0 max-h-dvh overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {children}
        </div>
      )}
    </aside>
  );
}
