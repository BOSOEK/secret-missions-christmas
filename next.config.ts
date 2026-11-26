import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The OG route reads these fonts from disk at runtime.
  outputFileTracingIncludes: { "/api/og": ["./assets/**"] },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
