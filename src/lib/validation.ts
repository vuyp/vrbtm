/** Shared by the sign-up form (client) and account creation (server). */
export const HANDLE_RE = /^[a-zA-Z0-9_]{3,20}$/;

/** Handles that would collide with a route or impersonate the product. */
export const RESERVED_HANDLES = new Set([
  "home", "explore", "search", "notifications", "bookmarks", "settings",
  "login", "signup", "logout", "about", "api", "tag", "compose", "admin",
  "verbatim", "status", "i", "help", "terms", "privacy", "followers",
  "following", "_next", "favicon.ico", "welcome", "topics", "drafts",
]);

/** Polls: enough room to be useful, few enough options to stay readable. */
export const POLL_MIN_OPTIONS = 2;
export const POLL_MAX_OPTIONS = 4;
export const POLL_OPTION_MAX_LENGTH = 40;
export const POLL_DURATIONS = [
  { hours: 1, label: "1 hour" },
  { hours: 6, label: "6 hours" },
  { hours: 24, label: "1 day" },
  { hours: 72, label: "3 days" },
  { hours: 168, label: "1 week" },
] as const;

/** How long after posting a revision is still allowed. */
export const EDIT_WINDOW_MS = 1000 * 60 * 60 * 24;

/** Parts allowed in one composed thread. */
export const MAX_THREAD_PARTS = 12;
