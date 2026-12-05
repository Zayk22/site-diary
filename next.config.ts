import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static, client-only app: `next build` writes plain files to `out/`.
  output: "export",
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
