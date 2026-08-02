"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Composer } from "./Composer";
import { Modal } from "./Modal";
import type { QuotedPost, User } from "@/lib/types";

type Target = {
  replyTo?: { id: string; handle: string } | null;
  quote?: QuotedPost | null;
  editing?: { id: string; body: string } | null;
};

type ComposerApi = {
  open: (target?: Target) => void;
  viewer: Pick<User, "handle" | "name"> | null;
};

const ComposerContext = createContext<ComposerApi>({ open: () => {}, viewer: null });

export const useComposer = () => useContext(ComposerContext);

function titleFor(target: Target | null): string {
  if (target?.editing) return "Edit post";
  if (target?.replyTo) return "Reply";
  if (target?.quote) return "Quote this post";
  return "New post";
}

/**
 * Hosts the one composer modal for the whole app, so a reply button anywhere —
 * feed, thread, profile, search — opens the same well-behaved surface.
 */
export function ComposerProvider({
  viewer,
  children,
}: {
  viewer: Pick<User, "handle" | "name"> | null;
  children: ReactNode;
}) {
  const [target, setTarget] = useState<Target | null>(null);

  const open = useCallback(
    (next?: Target) => {
      if (!viewer) {
        window.location.href = "/login";
        return;
      }
      setTarget(next ?? {});
    },
    [viewer],
  );

  const api = useMemo(() => ({ open, viewer }), [open, viewer]);

  return (
    <ComposerContext.Provider value={api}>
      {children}
      {viewer ? (
        <Modal
          open={target !== null}
          onClose={() => setTarget(null)}
          title={titleFor(target)}
        >
          <div className="px-4 py-4">
            <Composer
              /*
               * A fresh composer per target. Without the key, a reply box could
               * open still holding the text of the post you were quoting a
               * moment earlier — same component, different conversation.
               */
              key={
                target?.editing?.id ?? target?.replyTo?.id ?? target?.quote?.id ?? "new"
              }
              viewer={viewer}
              autoFocus
              replyTo={target?.replyTo ?? null}
              quote={target?.quote ?? null}
              editing={target?.editing ?? null}
              onPosted={() => setTarget(null)}
              onDone={() => setTarget(null)}
            />
          </div>
        </Modal>
      ) : null}
    </ComposerContext.Provider>
  );
}
