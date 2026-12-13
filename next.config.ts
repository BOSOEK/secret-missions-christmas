import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The OG route reads these fonts and the logo from disk at runtime.
  outputFileTracingIncludes: { "/api/og": ["./assets/**", "./src/app/icon.svg"] },
  // Old browsers and some crawlers ask for /favicon.ico without reading <link rel="icon">.
  async rewrites() {
    return [{ source: "/favicon.ico", destination: "/apple-icon" }];
  },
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
