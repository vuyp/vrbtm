"use client";

import { usePreferences } from "./Preferences";
import { ThemeToggle } from "./ThemeToggle";
import { ACCENTS, TYPE_SCALES } from "@/lib/preferences";
import { CheckIcon } from "./Icons";

function Row({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5 last:border-b-0">
      <div className="min-w-0">
        <p className="text-ui font-medium">{title}</p>
        {hint ? <p className="mt-0.5 text-meta text-muted">{hint}</p> : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

/** A segmented control — the right shape for three or four exclusive options. */
function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (next: T) => void;
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex rounded-full border border-line bg-surface-2 p-0.5"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={`rounded-full px-3 py-1.5 text-meta font-medium transition-colors ${
            value === option.value
              ? "bg-accent text-on-accent"
              : "text-muted hover:text-ink"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors ${
        checked ? "border-accent-line bg-accent" : "border-line bg-surface-2"
      }`}
    >
      <span
        aria-hidden
        className="absolute top-0.5 left-0.5 size-5 rounded-full bg-canvas shadow-sm transition-transform duration-200 ease-[cubic-bezier(.22,1,.36,1)]"
        style={{ transform: checked ? "translateX(20px)" : "translateX(0)" }}
      />
    </button>
  );
}

/**
 * Everything about how Verbatim looks and reads.
 *
 * Each control writes straight through to the document, so the panel is its own
 * preview: change the type scale and the words describing the type scale change
 * size while you're reading them.
 */
export function ReadingSettings() {
  const { prefs, set, reset } = usePreferences();

  return (
    <div className="overflow-hidden rounded-[16px] border border-line bg-surface/60">
      <Row title="Theme" hint="Press T anywhere to flip it.">
        <ThemeToggle />
      </Row>

      <Row title="Accent" hint="Used for links, focus and anything active.">
        <div role="radiogroup" aria-label="Accent colour" className="flex gap-1.5">
          {ACCENTS.map((accent) => (
            <button
              key={accent.value}
              type="button"
              role="radio"
              aria-checked={prefs.accent === accent.value}
              aria-label={accent.label}
              title={accent.label}
              onClick={() => set("accent", accent.value)}
              className={`grid size-7 place-items-center rounded-full ring-offset-2 ring-offset-canvas transition-transform hover:scale-110 ${
                prefs.accent === accent.value ? "ring-2 ring-ink" : ""
              }`}
              style={{ background: accent.swatch }}
            >
              {prefs.accent === accent.value ? (
                <CheckIcon size={14} className="text-white drop-shadow" />
              ) : null}
            </button>
          ))}
        </div>
      </Row>

      <Row title="Text size" hint="Scales the whole interface, not just posts.">
        <Segmented
          label="Text size"
          value={prefs.typeScale}
          options={TYPE_SCALES.map((t) => ({ value: t.value, label: t.short }))}
          onChange={(v) => set("typeScale", v)}
        />
      </Row>

      <Row title="Density" hint="How much air each row of the feed gets.">
        <Segmented
          label="Density"
          value={prefs.density}
          options={[
            { value: "comfortable", label: "Comfortable" },
            { value: "compact", label: "Compact" },
          ]}
          onChange={(v) => set("density", v)}
        />
      </Row>

      <Row title="Reading face" hint="Post bodies only — the interface stays sans.">
        <Segmented
          label="Reading face"
          value={prefs.face}
          options={[
            { value: "sans", label: "Sans" },
            { value: "serif", label: "Serif" },
          ]}
          onChange={(v) => set("face", v)}
        />
      </Row>

      <Row
        title="Motion"
        hint="Off removes every transition and animation in the product."
      >
        <Segmented
          label="Motion"
          value={prefs.motion}
          options={[
            { value: "full", label: "Full" },
            { value: "reduced", label: "Reduced" },
          ]}
          onChange={(v) => set("motion", v)}
        />
      </Row>

      <Row
        title="Show counts in the feed"
        hint="Off hides likes and replies until you open a post."
      >
        <Switch
          label="Show counts in the feed"
          checked={prefs.showCounts}
          onChange={(v) => set("showCounts", v)}
        />
      </Row>

      <Row title="Reset" hint="Put every reading preference back to its default.">
        <button
          type="button"
          onClick={reset}
          className="rounded-full border border-line px-4 py-2 text-ui font-semibold transition hover:bg-surface-2"
        >
          Reset
        </button>
      </Row>
    </div>
  );
}
