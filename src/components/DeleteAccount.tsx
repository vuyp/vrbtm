"use client";

import { useState, useTransition } from "react";
import { deleteAccountAction } from "@/lib/actions";
import { Modal } from "./Modal";
import { useToast } from "./Toast";

/**
 * Account deletion.
 *
 * Typing the handle is the point: it makes the action deliberate without
 * hiding it, and it's the only confirmation that can't be clicked through by
 * muscle memory.
 */
export function DeleteAccount({ handle }: { handle: string }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  const matches = value.trim().toLowerCase() === handle.toLowerCase();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-[14px] border border-rose/30 px-4 py-3 text-ui font-semibold text-rose transition hover:bg-rose-soft"
      >
        Delete this account
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Delete your account"
        width="max-w-[28rem]"
        align="center"
      >
        <div className="p-5">
          <p className="text-ui leading-relaxed text-muted">
            This removes @{handle} along with every post, reply, like, bookmark
            and follow attached to it. Replies other people wrote under your
            posts go too. There is no undo and no export.
          </p>

          <label className="mt-4 block text-caption font-medium">
            Type <span className="font-semibold text-ink">{handle}</span> to confirm
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoComplete="off"
              className="mt-1.5 w-full rounded-[10px] border border-line bg-canvas px-3 py-2 text-ui outline-none focus:border-rose"
            />
          </label>

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full border border-line px-4 py-2 text-ui font-semibold transition hover:bg-surface-2"
            >
              Keep my account
            </button>
            <button
              type="button"
              disabled={!matches || pending}
              onClick={() =>
                startTransition(async () => {
                  const result = await deleteAccountAction(value);
                  if (result?.error) toast(result.error, { tone: "error" });
                })
              }
              className="rounded-full bg-rose px-4 py-2 text-ui font-semibold text-white transition enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {pending ? "Deleting…" : "Delete for good"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
