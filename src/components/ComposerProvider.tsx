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
};

type ComposerApi = {
  open: (target?: Target) => void;
  viewer: Pick<User, "handle" | "name"> | null;
};

const ComposerContext = createContext<ComposerApi>({ open: () => {}, viewer: null });

export const useComposer = () => useContext(ComposerContext);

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
          title={
            target?.replyTo ? "Reply" : target?.quote ? "Quote this post" : "New post"
          }
        >
          <div className="px-4 py-4">
            <Composer
              viewer={viewer}
              autoFocus
              replyTo={target?.replyTo ?? null}
              quote={target?.quote ?? null}
              onPosted={() => setTarget(null)}
            />
          </div>
        </Modal>
      ) : null}
    </ComposerContext.Provider>
  );
}
