import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  // Keep the development badge off the lower-left lane labels.
  devIndicators: false,
};

export default nextConfig;
