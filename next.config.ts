import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The short link on the printed shop card (/card): lands on the home page tagged as a shop visit.
  async redirects() {
    return [{ source: '/fit', destination: '/?utm_source=shop&utm_medium=print&utm_campaign=fitting_card', permanent: false }];
  },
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
