"use client";

import { useEffect } from "react";
import { markNotificationsReadAction } from "@/lib/actions";

/** Clears the unread badge once the list has actually been looked at. */
export function MarkNotificationsRead({ unread }: { unread: number }) {
  useEffect(() => {
    if (unread === 0) return;
    const t = setTimeout(() => {
      markNotificationsReadAction();
    }, 1200);
    return () => clearTimeout(t);
  }, [unread]);

  return null;
}
