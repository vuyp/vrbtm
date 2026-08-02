"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { clearNotificationsAction } from "@/lib/actions";
import { useToast } from "./Toast";
import { Modal } from "./Modal";
import { TrashIcon } from "./Icons";

/**
 * Clearing notifications is not undoable, so it asks — but only once, and in a
 * dialog that says exactly what will be gone.
 */
export function ClearNotifications() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { toast } = useToast();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-meta font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink"
      >
        <TrashIcon size={15} />
        <span className="hidden sm:inline">Clear all</span>
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Clear notifications"
        width="max-w-[26rem]"
        align="center"
      >
        <div className="p-5">
          <p className="text-ui leading-relaxed text-muted">
            Every notification will be removed from this list. The likes, replies
            and follows themselves stay exactly where they are — only the record
            of being told about them goes.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full border border-line px-4 py-2 text-ui font-semibold transition hover:bg-surface-2"
            >
              Keep them
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await clearNotificationsAction();
                  setOpen(false);
                  toast("Notifications cleared.");
                  router.refresh();
                })
              }
              className="rounded-full bg-rose px-4 py-2 text-ui font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
            >
              {pending ? "Clearing…" : "Clear all"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
