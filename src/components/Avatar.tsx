import Link from "next/link";

/** Stable 32-bit hash so a handle always draws the same portrait. */
function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function initials(name: string, handle: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return handle.slice(0, 2).toUpperCase();
}

/**
 * Generated portraits: a two-stop gradient plus an off-centre highlight, seeded
 * by the handle. No uploads, no broken image states, and every account in the
 * product looks intentionally art-directed.
 */
export function avatarStyle(handle: string): React.CSSProperties {
  const h = hash(handle);
  const hue = h % 360;
  const hue2 = (hue + 34 + (h % 46)) % 360;
  const x = 24 + (h % 40);
  const y = 18 + ((h >> 5) % 40);
  return {
    backgroundImage: `radial-gradient(circle at ${x}% ${y}%, hsl(${hue2} 92% 70%) 0%, transparent 62%), linear-gradient(148deg, hsl(${hue} 78% 56%) 0%, hsl(${(hue + 300) % 360} 70% 38%) 100%)`,
  };
}

export function bannerStyle(handle: string): React.CSSProperties {
  const h = hash(`${handle}-banner`);
  const hue = h % 360;
  return {
    backgroundImage: `radial-gradient(120% 140% at 12% 8%, hsl(${hue} 82% 58% / 0.95) 0%, transparent 55%),
      radial-gradient(100% 120% at 88% 14%, hsl(${(hue + 58) % 360} 86% 52% / 0.85) 0%, transparent 58%),
      radial-gradient(140% 160% at 55% 120%, hsl(${(hue + 290) % 360} 72% 42% / 0.9) 0%, transparent 62%),
      linear-gradient(160deg, hsl(${hue} 40% 16%), hsl(${(hue + 40) % 360} 45% 9%))`,
  };
}

type AvatarProps = {
  handle: string;
  name: string;
  size?: number;
  className?: string;
  /** Wrap in a link to the profile. Off inside other links. */
  link?: boolean;
};

export function Avatar({
  handle,
  name,
  size = 44,
  className = "",
  link = true,
}: AvatarProps) {
  const inner = (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full ring-1 ring-black/10 ring-inset select-none ${className}`}
      style={{ ...avatarStyle(handle), width: size, height: size }}
      aria-hidden={link ? undefined : true}
    >
      <span
        className="wordmark text-white/95 mix-blend-luminosity"
        style={{ fontSize: Math.round(size * 0.42), textShadow: "0 1px 2px rgba(0,0,0,.28)" }}
      >
        {initials(name, handle)}
      </span>
      <span className="absolute inset-0 rounded-full bg-gradient-to-b from-white/18 to-transparent" />
    </span>
  );

  if (!link) return inner;
  return (
    <Link
      href={`/${handle}`}
      aria-label={`${name} (@${handle})`}
      className="shrink-0 transition-opacity hover:opacity-88 focus-visible:opacity-88"
    >
      {inner}
    </Link>
  );
}
