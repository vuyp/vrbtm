import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  experimental: {
    // Server Actions receive small text payloads only.
    serverActions: { bodySizeLimit: "1mb" },
  },
};

export default nextConfig;
