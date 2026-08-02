import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

/**
 * A hand-tuned 24px stroke icon set. Everything shares the same grid, cap and
 * join so the interface reads as one drawing rather than a pile of imports.
 */
function Icon({ size = 22, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const HomeIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3.5 10.4 12 3.6l8.5 6.8V19a1.6 1.6 0 0 1-1.6 1.6h-3.3v-5.4h-7.2v5.4H5.1A1.6 1.6 0 0 1 3.5 19z" />
  </Icon>
);

export const CompassIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.6" />
    <path d="m14.9 9.1-1.4 4.4-4.4 1.4 1.4-4.4z" />
  </Icon>
);

export const BellIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M18 8.6a6 6 0 1 0-12 0c0 4-1.5 5.2-2 6 .3.8 1 1.2 1.8 1.2h12.4c.8 0 1.5-.4 1.8-1.2-.5-.8-2-2-2-6Z" />
    <path d="M10.2 19.2a2.1 2.1 0 0 0 3.6 0" />
  </Icon>
);

export const BookmarkIcon = ({ filled, ...p }: IconProps & { filled?: boolean }) => (
  <Icon {...p} fill={filled ? "currentColor" : "none"}>
    <path d="M6.4 4.8h11.2v15.4L12 16.3l-5.6 3.9z" />
  </Icon>
);

export const UserIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="8.5" r="3.9" />
    <path d="M4.6 20.2a7.6 7.6 0 0 1 14.8 0" />
  </Icon>
);

export const UsersIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="9.6" cy="9" r="3.4" />
    <path d="M3.3 19.4a6.4 6.4 0 0 1 12.6 0" />
    <path d="M16.2 6.1a3.4 3.4 0 0 1 0 6.4M17.7 14.4a6.4 6.4 0 0 1 3 4.6" />
  </Icon>
);

export const SettingsIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="2.9" />
    <path d="M19.3 14.4a1.4 1.4 0 0 0 .3 1.6l.1.1a1.7 1.7 0 1 1-2.4 2.4l-.1-.1a1.4 1.4 0 0 0-2.4 1v.3a1.7 1.7 0 1 1-3.4 0v-.2a1.4 1.4 0 0 0-2.4-1l-.2.1a1.7 1.7 0 1 1-2.4-2.4l.1-.1a1.4 1.4 0 0 0-1-2.4h-.2a1.7 1.7 0 1 1 0-3.4h.2a1.4 1.4 0 0 0 1-2.4l-.1-.2a1.7 1.7 0 1 1 2.4-2.4l.1.1a1.4 1.4 0 0 0 1.6.3h.1a1.4 1.4 0 0 0 .9-1.3v-.2a1.7 1.7 0 1 1 3.4 0v.2a1.4 1.4 0 0 0 2.4 1l.2-.1a1.7 1.7 0 1 1 2.4 2.4l-.1.1a1.4 1.4 0 0 0-.3 1.6v.1a1.4 1.4 0 0 0 1.3.9h.2a1.7 1.7 0 1 1 0 3.4h-.2a1.4 1.4 0 0 0-1.3.9z" />
  </Icon>
);

export const SearchIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="10.9" cy="10.9" r="6.6" />
    <path d="m15.7 15.7 4 4" />
  </Icon>
);

export const FeatherIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M19.6 4.4a5.4 5.4 0 0 0-7.7 0L5 11.4V19h7.6l7-7a5.4 5.4 0 0 0 0-7.6Z" />
    <path d="M17.5 6.5 8 16M15.5 10.5H10" />
  </Icon>
);

export const ReplyIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M20.3 12.6c0 3.9-3.7 7-8.3 7a9.8 9.8 0 0 1-2.6-.4l-5 1.6 1.6-3.8a6.5 6.5 0 0 1-2-4.4c0-3.9 3.7-7 8.3-7s8 3.1 8 7Z" />
  </Icon>
);

export const RepostIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.6 9.2V8a3 3 0 0 1 3-3h9.1" />
    <path d="m14.2 2.6 2.7 2.5-2.7 2.5" />
    <path d="M19.4 14.8V16a3 3 0 0 1-3 3H7.3" />
    <path d="m9.8 21.4-2.7-2.5 2.7-2.5" />
  </Icon>
);

export const HeartIcon = ({ filled, ...p }: IconProps & { filled?: boolean }) => (
  <Icon {...p} fill={filled ? "currentColor" : "none"}>
    <path d="M12 20.1s-7.6-4.5-7.6-9.5a4.3 4.3 0 0 1 7.6-2.8 4.3 4.3 0 0 1 7.6 2.8c0 5-7.6 9.5-7.6 9.5Z" />
  </Icon>
);

export const ShareIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3.8v11.4" />
    <path d="m8 7.6 4-3.8 4 3.8" />
    <path d="M5.4 13.4V18a2 2 0 0 0 2 2h9.2a2 2 0 0 0 2-2v-4.6" />
  </Icon>
);

export const MoreIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="5.6" cy="12" r="1.1" fill="currentColor" />
    <circle cx="12" cy="12" r="1.1" fill="currentColor" />
    <circle cx="18.4" cy="12" r="1.1" fill="currentColor" />
  </Icon>
);

export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m6.4 6.4 11.2 11.2M17.6 6.4 6.4 17.6" />
  </Icon>
);

export const ArrowLeftIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M19 12H5.4" />
    <path d="m11 5.4-5.6 6.6 5.6 6.6" />
  </Icon>
);

export const SunIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.8v2M12 19.2v2M4.2 12h-2M21.8 12h-2M6.5 6.5 5 5M19 19l-1.5-1.5M17.5 6.5 19 5M5 19l1.5-1.5" />
  </Icon>
);

export const MoonIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M20 14.4A8.4 8.4 0 0 1 9.6 4a8.4 8.4 0 1 0 10.4 10.4Z" />
  </Icon>
);

export const SparkIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3.4c.7 3.9 1.9 5.1 5.8 5.8-3.9.7-5.1 1.9-5.8 5.8-.7-3.9-1.9-5.1-5.8-5.8 3.9-.7 5.1-1.9 5.8-5.8Z" />
    <path d="M18.4 15.2c.4 1.9.9 2.4 2.8 2.8-1.9.4-2.4.9-2.8 2.8-.4-1.9-.9-2.4-2.8-2.8 1.9-.4 2.4-.9 2.8-2.8Z" />
  </Icon>
);

export const LinkIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M10.2 13.8a3.4 3.4 0 0 0 5 .3l2.6-2.6a3.4 3.4 0 0 0-4.8-4.8l-1.5 1.5" />
    <path d="M13.8 10.2a3.4 3.4 0 0 0-5-.3l-2.6 2.6a3.4 3.4 0 0 0 4.8 4.8l1.5-1.5" />
  </Icon>
);

export const CalendarIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.8" y="5.4" width="16.4" height="14.8" rx="2.4" />
    <path d="M3.8 10h16.4M8.4 3.4v3.4M15.6 3.4v3.4" />
  </Icon>
);

export const PinIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M19 10.4c0 5-7 10.2-7 10.2s-7-5.2-7-10.2a7 7 0 1 1 14 0Z" />
    <circle cx="12" cy="10.2" r="2.5" />
  </Icon>
);

export const QuoteIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9.6 6.4C7 7.6 5.4 10 5.4 12.8v4.8h5.4v-5.4H8.2c0-2 .6-3.4 2.4-4.4zM19.6 6.4C17 7.6 15.4 10 15.4 12.8v4.8h5.4v-5.4h-2.6c0-2 .6-3.4 2.4-4.4z" />
  </Icon>
);

export const TrashIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.8 6.8h14.4M9.4 6.8V5.2a1.4 1.4 0 0 1 1.4-1.4h2.4a1.4 1.4 0 0 1 1.4 1.4v1.6" />
    <path d="M6.6 6.8 7.4 19a1.6 1.6 0 0 0 1.6 1.5h6a1.6 1.6 0 0 0 1.6-1.5l.8-12.2" />
  </Icon>
);

export const LogoutIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M14.4 7.6V5.8a1.8 1.8 0 0 0-1.8-1.8H6.2a1.8 1.8 0 0 0-1.8 1.8v12.4A1.8 1.8 0 0 0 6.2 20h6.4a1.8 1.8 0 0 0 1.8-1.8v-1.8" />
    <path d="M9.6 12h10M16.4 8.6 19.8 12l-3.4 3.4" />
  </Icon>
);

export const CheckIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m5 12.8 4.4 4.2L19 6.8" />
  </Icon>
);

export const KeyboardIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="2.8" y="6.4" width="18.4" height="11.2" rx="2.2" />
    <path d="M7 10h.01M10.5 10h.01M14 10h.01M17.4 10h.01M7 13.4h.01M17.4 13.4h.01M10 13.4h4.5" />
  </Icon>
);

export const TrendIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m3.8 16.6 5-5.4 3.4 3 4-4.6" />
    <path d="M20.2 6.4h-4.2M20.2 6.4v4.2" />
  </Icon>
);

export const PollIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.6 19.4V10M12 19.4V4.6M19.4 19.4v-6" />
  </Icon>
);

export const PencilIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M15.9 4.6a2.1 2.1 0 0 1 3 3L9.2 17.3l-4 1 1-4z" />
    <path d="M14.2 6.3l3 3" />
  </Icon>
);

export const MuteIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M11 5.2 6.8 8.8H4a1 1 0 0 0-1 1v4.4a1 1 0 0 0 1 1h2.8L11 18.8z" />
    <path d="m15.4 9.6 5 4.8M20.4 9.6l-5 4.8" />
  </Icon>
);

export const BlockIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.6" />
    <path d="m5.9 5.9 12.2 12.2" />
  </Icon>
);

export const ClockIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.6" />
    <path d="M12 7.2V12l3.2 2" />
  </Icon>
);

export const PlusIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 5.4v13.2M5.4 12h13.2" />
  </Icon>
);

export const GlobeIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.6" />
    <path d="M3.6 12h16.8" />
    <path d="M12 3.4a13 13 0 0 1 0 17.2 13 13 0 0 1 0-17.2Z" />
  </Icon>
);

export const AtIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="3.6" />
    <path d="M15.6 8.4v4.8a2.7 2.7 0 0 0 5.4 0V12a9 9 0 1 0-3.6 7.2" />
  </Icon>
);

export const HashIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9.4 4.2 7.6 19.8M16.4 4.2l-1.8 15.6M4.6 9h15M3.9 15h15" />
  </Icon>
);

export const ChevronDownIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m6.4 9.6 5.6 5.2 5.6-5.2" />
  </Icon>
);

export const SlidersIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.6 7.6h6.2M15.2 7.6h4.2M4.6 16.4h4.2M13.6 16.4h5.8" />
    <circle cx="13" cy="7.6" r="2.2" />
    <circle cx="11.4" cy="16.4" r="2.2" />
  </Icon>
);

export const TypeIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.6 7V5.2h14.8V7M12 5.4v13.4M9 18.8h6" />
  </Icon>
);

export const HistoryIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3.8 12a8.2 8.2 0 1 0 2.5-5.9" />
    <path d="M3.6 4.6v4h4" />
    <path d="M12 7.8V12l3 1.8" />
  </Icon>
);

export const ThreadIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="6.4" cy="6" r="2.2" />
    <circle cx="6.4" cy="18" r="2.2" />
    <path d="M6.4 8.2v7.6" />
    <path d="M10.4 6h9.2M10.4 12h7M10.4 18h9.2" />
  </Icon>
);

export const ShieldIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3.4 5 6v5.6c0 4 2.9 7.6 7 9 4.1-1.4 7-5 7-9V6z" />
    <path d="m9 12 2.2 2.2L15.4 10" />
  </Icon>
);

export const ArrowUpIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 19V5.4" />
    <path d="m5.4 11.6 6.6-6.2 6.6 6.2" />
  </Icon>
);

/** The verification mark — a serif-flavoured seal rather than a plain tick. */
export function VerifiedBadge({ size = 15, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-label="Verified account"
      role="img"
    >
      <path
        fill="currentColor"
        d="M12 1.6 14.6 4l3.4-.4.9 3.3 3 1.7-1.3 3.2 1.3 3.2-3 1.7-.9 3.3-3.4-.4L12 22.4 9.4 20l-3.4.4-.9-3.3-3-1.7 1.3-3.2L2.1 9l3-1.7.9-3.3L9.4 4z"
      />
      <path
        fill="none"
        stroke="var(--canvas)"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m7.9 12.2 2.8 2.7 5.4-5.6"
      />
    </svg>
  );
}
