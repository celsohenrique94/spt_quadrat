import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Libera o acesso ao `next dev` pelo celular na rede local (IP deste computador).
  allowedDevOrigins: ["192.168.100.5"],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
