import type { NextConfig } from "next";

/**
 * Codespaces (and most cloud dev environments) serve the app through an HTTPS
 * proxy on a different hostname than the server binds to. Server Actions
 * compare the request Origin against the forwarded host and reject anything
 * that doesn't line up, which shows up as every button silently failing.
 * Trusting the known preview domains fixes that without loosening anything for
 * a real deployment.
 */
const PREVIEW_ORIGINS = [
  "*.app.github.dev",
  "*.githubpreview.dev",
  "*.gitpod.io",
  "localhost:3000",
];

const extraOrigins = (process.env.VERBATIM_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  experimental: {
    serverActions: {
      // Server Actions receive small text payloads only.
      bodySizeLimit: "1mb",
      allowedOrigins: [...PREVIEW_ORIGINS, ...extraOrigins],
    },
  },
};

export default nextConfig;
