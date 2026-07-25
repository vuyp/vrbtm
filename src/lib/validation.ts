/** Shared by the sign-up form (client) and account creation (server). */
export const HANDLE_RE = /^[a-zA-Z0-9_]{3,20}$/;

/** Handles that would collide with a route or impersonate the product. */
export const RESERVED_HANDLES = new Set([
  "home", "explore", "search", "notifications", "bookmarks", "settings",
  "login", "signup", "logout", "about", "api", "tag", "compose", "admin",
  "verbatim", "status", "i", "help", "terms", "privacy", "followers",
  "following", "_next", "favicon.ico",
]);
