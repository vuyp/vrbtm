"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_PREFERENCES,
  normalise,
  PREFS_KEY,
  type Preferences,
} from "@/lib/preferences";

type PreferencesApi = {
  prefs: Preferences;
  set: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
  reset: () => void;
};

const PreferencesContext = createContext<PreferencesApi>({
  prefs: DEFAULT_PREFERENCES,
  set: () => {},
  reset: () => {},
});

export const usePreferences = () => useContext(PreferencesContext);

/** Mirror the whole preference set onto `<html>` for CSS to read. */
function apply(prefs: Preferences): void {
  const d = document.documentElement;
  d.dataset.density = prefs.density;
  d.dataset.type = prefs.typeScale;
  d.dataset.accent = prefs.accent;
  d.dataset.face = prefs.face;
  d.dataset.motion = prefs.motion;
  d.dataset.counts = prefs.showCounts ? "on" : "off";
}

/**
 * Holds the reading preferences.
 *
 * The bootstrap script has already put the right attributes on `<html>`, so
 * this provider starts from defaults and reconciles on mount — it never causes
 * a visible change, only a state one.
 */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFERENCES);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(PREFS_KEY);
      const next = normalise(stored ? JSON.parse(stored) : {});
      // Nothing stored and the system asks for less motion: honour the system.
      if (!stored && matchMedia("(prefers-reduced-motion: reduce)").matches) {
        next.motion = "reduced";
      }
      setPrefs(next);
      apply(next);
    } catch {
      /* storage unavailable — defaults are already on the document */
    }
  }, []);

  const set = useCallback<PreferencesApi["set"]>((key, value) => {
    setPrefs((current) => {
      const next = { ...current, [key]: value };
      apply(next);
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        /* the choice still applies for this session */
      }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setPrefs(DEFAULT_PREFERENCES);
    apply(DEFAULT_PREFERENCES);
    try {
      localStorage.removeItem(PREFS_KEY);
    } catch {
      /* ignored */
    }
  }, []);

  const api = useMemo(() => ({ prefs, set, reset }), [prefs, set, reset]);

  return (
    <PreferencesContext.Provider value={api}>{children}</PreferencesContext.Provider>
  );
}
