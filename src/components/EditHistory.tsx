"use client";

import { useEffect, useState } from "react";
import { Modal } from "./Modal";
import { postHistoryAction } from "@/lib/search-actions";
import { formatExact } from "@/lib/format";
import type { PostEdit } from "@/lib/types";

/**
 * Every wording a post has had, newest first.
 *
 * An edit that quietly rewrites the past is worse than no edit at all — the
 * replies underneath were answering something. This is what makes editing
 * safe to offer: the previous text is still here, and anyone can read it.
 */
export function EditHistory({
  postId,
  current,
  open,
  onClose,
}: {
  postId: string;
  current: { body: string; at: number };
  open: boolean;
  onClose: () => void;
}) {
  const [edits, setEdits] = useState<PostEdit[] | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setEdits(null);
    postHistoryAction(postId).then((rows) => {
      if (!cancelled) setEdits(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [open, postId]);

  return (
    <Modal open={open} onClose={onClose} title="Edit history" width="max-w-[34rem]">
      <div className="max-h-[60vh] overflow-y-auto p-4">
        <article className="rounded-[14px] border border-accent-line bg-accent-soft/40 p-3.5">
          <p className="mb-1.5 flex items-center gap-2 text-meta font-semibold text-accent">
            Current
            <span className="font-normal text-muted">{formatExact(current.at)}</span>
          </p>
          <p className="prose-post text-ui">{current.body}</p>
        </article>

        {edits === null ? (
          <div className="mt-3 space-y-2">
            <div className="skeleton h-16" />
            <div className="skeleton h-16" />
          </div>
        ) : edits.length === 0 ? (
          <p className="mt-4 text-center text-ui text-muted">
            No earlier versions were recorded.
          </p>
        ) : (
          <ol className="mt-3 flex flex-col gap-2">
            {edits.map((edit, i) => (
              <li
                key={edit.id}
                className="rounded-[14px] border border-line bg-surface/60 p-3.5"
              >
                <p className="mb-1.5 flex items-center gap-2 text-meta font-medium text-muted">
                  {i === 0 ? "Previous" : `Version ${edits.length - i}`}
                  <span className="text-faint">replaced {formatExact(edit.created_at)}</span>
                </p>
                <p className="prose-post text-ui text-muted">{edit.body}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Modal>
  );
}
