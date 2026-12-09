import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    // Security upgrade marker set by `next upgrade`.
    agentUpgrade: "security",
  },
};

export default nextConfig;
