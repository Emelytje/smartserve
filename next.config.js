const withPWA = require("next-pwa")({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === "development",
  runtimeCaching: [
    {
      // API-antwoorden: netwerk eerst, val terug op cache bij offline
      urlPattern: /^https?:\/\/.*\/api\/.*/,
      handler: "NetworkFirst",
      options: {
        cacheName: "api-cache",
        expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 }, // 1 uur
        networkTimeoutSeconds: 5,
      },
    },
    {
      // Statische pagina's: cache eerst voor snelle offline toegang
      urlPattern: /^https?:\/\/.*\/(dashboard|tables|orders|kitchen)/,
      handler: "StaleWhileRevalidate",
      options: { cacheName: "pages-cache" },
    },
  ],
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
    ],
  },
};

module.exports = withPWA(nextConfig);
