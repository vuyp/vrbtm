"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, MenuItem } from "./Menu";
import { useToast } from "./Toast";
import { toggleBlockAction, toggleMuteAction } from "@/lib/actions";
import { BlockIcon, LinkIcon, MoreIcon, MuteIcon } from "./Icons";

/**
 * The overflow menu beside a profile's follow button: the actions you take
 * about a person rather than about one of their posts.
 */
export function ProfileMenu({
  userId,
  handle,
  muted,
  blocked,
  signedIn,
}: {
  userId: string;
  handle: string;
  muted: boolean;
  blocked: boolean;
  signedIn: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/${handle}`);
      toast("Profile link copied.", { tone: "success" });
    } catch {
      toast("Couldn’t copy the link.", { tone: "error" });
    }
  }

  return (
    <Menu
      align="end"
      trigger={({ toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-label={`More options for @${handle}`}
          className="grid size-9 place-items-center rounded-full border border-line-strong text-muted transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <MoreIcon size={18} />
        </button>
      )}
    >
      {(close) => (
        <>
          <MenuItem
            icon={<LinkIcon />}
            onClick={() => {
              close();
              copyLink();
            }}
          >
            Copy link to profile
          </MenuItem>

          {signedIn ? (
            <>
              <div className="my-1 h-px bg-line" />
              <MenuItem
                icon={<MuteIcon />}
                onClick={async () => {
                  if (busy) return;
                  setBusy(true);
                  close();
                  const r = await toggleMuteAction(userId);
                  toast(
                    r.active
                      ? `Muted @${handle}. Their posts leave your feeds; they aren’t told.`
                      : `Unmuted @${handle}.`,
                  );
                  setBusy(false);
                  router.refresh();
                }}
              >
                {muted ? `Unmute @${handle}` : `Mute @${handle}`}
              </MenuItem>
              <MenuItem
                icon={<BlockIcon />}
                tone="danger"
                onClick={async () => {
                  if (busy) return;
                  setBusy(true);
                  close();
                  const r = await toggleBlockAction(userId);
                  toast(
                    r.active
                      ? `Blocked @${handle}. Any follow between you has been removed.`
                      : `Unblocked @${handle}.`,
                  );
                  setBusy(false);
                  router.refresh();
                }}
              >
                {blocked ? `Unblock @${handle}` : `Block @${handle}`}
              </MenuItem>
            </>
          ) : null}
        </>
      )}
    </Menu>
  );
}
