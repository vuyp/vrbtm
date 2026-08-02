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

/*
 * A fixed, hand-picked set of duotones rather than a hue spun off the hash.
 * Generated hues wander into neon and clash with the interface; a closed
 * palette means any two accounts sitting next to each other still look like
 * they belong to the same product. Every pair carries white text at 4.5:1.
 */
const PALETTE: [string, string][] = [
  ["#a04e2c", "#68300f"], // terracotta
  ["#2a6f6d", "#134241"], // teal
  ["#4a5568", "#272d3a"], // slate
  ["#5d4e98", "#342b5c"], // iris
  ["#297d56", "#114b33"], // emerald
  ["#993b54", "#5c1f30"], // wine
  ["#3960b0", "#1f3c71"], // cobalt
  ["#7b6c28", "#473e12"], // olive
  ["#ad6b21", "#6b3e0e"], // amber
  ["#44784d", "#25482c"], // moss
  ["#804385", "#4c2451"], // plum
  ["#345489", "#1c3250"], // navy
  ["#97483a", "#5c261d"], // brick
  ["#42717e", "#24424a"], // steel
];

function tones(handle: string): [string, string] {
  return PALETTE[hash(handle) % PALETTE.length];
}

/** Generated portraits: a flat two-tone wash seeded by the handle. */
export function avatarStyle(handle: string): React.CSSProperties {
  const [a, b] = tones(handle);
  return { backgroundImage: `linear-gradient(150deg, ${a} 0%, ${b} 100%)` };
}

/** The same duotone stretched wide, calm enough to sit behind a profile. */
export function bannerStyle(handle: string): React.CSSProperties {
  const [a, b] = tones(handle);
  return {
    backgroundColor: b,
    backgroundImage: `linear-gradient(103deg, ${b} 0%, ${a} 52%, ${b} 100%)`,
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
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full select-none ${className}`}
      style={{ ...avatarStyle(handle), width: size, height: size }}
      aria-hidden={link ? undefined : true}
    >
      {/* Below ~26px the initials are illegible anyway — a facepile reads as
          a row of identities, not as text. */}
      {size >= 26 ? (
        <span
          className="font-semibold text-white/90"
          style={{ fontSize: Math.round(size * 0.38), letterSpacing: "-0.02em" }}
        >
          {initials(name, handle)}
        </span>
      ) : null}
    </span>
  );

  if (!link) return inner;
  return (
    <Link
      href={`/${handle}`}
      aria-label={`${name} (@${handle})`}
      className="shrink-0 transition-opacity hover:opacity-85 focus-visible:opacity-85"
    >
      {inner}
    </Link>
  );
}
