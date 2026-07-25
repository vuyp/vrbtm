import Link from "next/link";
import { Avatar } from "./Avatar";
import { FollowButton } from "./FollowButton";
import { VerifiedBadge } from "./Icons";
import type { UserCard } from "@/lib/types";

export function UserRow({
  user,
  signedIn,
  showBio = true,
  className = "",
}: {
  user: UserCard;
  signedIn: boolean;
  showBio?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface/55 sm:px-5 ${className}`}>
      <Avatar handle={user.handle} name={user.name} size={44} />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/${user.handle}`}
              className="flex items-center gap-1 text-[15px] font-semibold tracking-[-0.01em] hover:underline underline-offset-2"
            >
              <span className="truncate">{user.name}</span>
              {user.verified ? (
                <VerifiedBadge size={14} className="shrink-0 text-accent" />
              ) : null}
            </Link>
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[14px] text-muted">@{user.handle}</span>
              {user.follows_you && showBio ? (
                <span className="shrink-0 rounded-[5px] bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium text-muted">
                  Follows you
                </span>
              ) : null}
            </div>
          </div>

          {user.is_self ? null : (
            <FollowButton
              userId={user.id}
              handle={user.handle}
              following={!!user.is_following}
              signedIn={signedIn}
              size="sm"
            />
          )}
        </div>

        {showBio && user.bio ? (
          <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-muted">
            {user.bio}
          </p>
        ) : null}
      </div>
    </div>
  );
}
