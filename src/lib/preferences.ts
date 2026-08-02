/**
 * Reading preferences.
 *
 * Everything here is a presentation choice, so it lives entirely on the client:
 * one localStorage key, applied to `<html>` as data attributes before first
 * paint. CSS reads the attributes; no component ever asks what the density is,
 * it just uses the tokens that density already changed.
 */

export const PREFS_KEY = "verbatim-prefs";

export type Density = "comfortable" | "compact";
export type TypeScale = "small" | "regular" | "large" | "xlarge";
export type Accent = "ember" | "ink" | "moss" | "iris" | "sea";
export type ReadingFace = "sans" | "serif";
export type Motion = "full" | "reduced";

export type Preferences = {
  density: Density;
  typeScale: TypeScale;
  accent: Accent;
  /** The typeface post bodies are set in. Chrome stays sans either way. */
  face: ReadingFace;
  motion: Motion;
  /** Show the counts under every post, or keep them for the post page only. */
  showCounts: boolean;
  /** Open links to other sites in a new tab. */
  externalNewTab: boolean;
};

export const DEFAULT_PREFERENCES: Preferences = {
  density: "comfortable",
  typeScale: "regular",
  accent: "ember",
  face: "sans",
  motion: "full",
  showCounts: true,
  externalNewTab: true,
};

export const ACCENTS: { value: Accent; label: string; swatch: string }[] = [
  { value: "ember", label: "Ember", swatch: "#ff5b34" },
  { value: "ink", label: "Ink", swatch: "#6b7cff" },
  { value: "moss", label: "Moss", swatch: "#3fae6a" },
  { value: "iris", label: "Iris", swatch: "#b45cf0" },
  { value: "sea", label: "Sea", swatch: "#12a5c4" },
];

export const TYPE_SCALES: { value: TypeScale; label: string; short: string }[] = [
  { value: "small", label: "Small", short: "S" },
  { value: "regular", label: "Regular", short: "M" },
  { value: "large", label: "Large", short: "L" },
  { value: "xlarge", label: "Largest", short: "XL" },
];

/** Narrow whatever is in storage back to a valid Preferences object. */
export function normalise(raw: unknown): Preferences {
  const input = (raw ?? {}) as Partial<Preferences>;
  const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
    allowed.includes(value as T) ? (value as T) : fallback;

  return {
    density: oneOf(input.density, ["comfortable", "compact"], "comfortable"),
    typeScale: oneOf(
      input.typeScale,
      ["small", "regular", "large", "xlarge"],
      "regular",
    ),
    accent: oneOf(input.accent, ["ember", "ink", "moss", "iris", "sea"], "ember"),
    face: oneOf(input.face, ["sans", "serif"], "sans"),
    motion: oneOf(input.motion, ["full", "reduced"], "full"),
    showCounts: input.showCounts !== false,
    externalNewTab: input.externalNewTab !== false,
  };
}

/**
 * The script that runs before first paint.
 *
 * It has to be inline, tiny and dependency-free: any preference resolved after
 * hydration is a preference the reader watches get applied, which is worse than
 * not having it. Theme is resolved here too so there is only one such script.
 */
export const PREFERENCES_BOOTSTRAP = `(function(){
try{
  var d=document.documentElement;
  var t=localStorage.getItem('verbatim-theme');
  d.dataset.theme=t||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');
  var p=JSON.parse(localStorage.getItem('${PREFS_KEY}')||'{}');
  d.dataset.density=p.density||'comfortable';
  d.dataset.type=p.typeScale||'regular';
  d.dataset.accent=p.accent||'ember';
  d.dataset.face=p.face||'sans';
  d.dataset.motion=p.motion||(matchMedia('(prefers-reduced-motion: reduce)').matches?'reduced':'full');
  d.dataset.counts=p.showCounts===false?'off':'on';
}catch(e){
  document.documentElement.dataset.theme='dark';
}
})();`;
