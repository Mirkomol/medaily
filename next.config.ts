import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Hammaga butun sahifa beriladi. Oqim bilan kelgan matnni React brauzerda
  // 300 ms ushlab turadi, metadata esa <head>dan tashqarida qoladi; SQLite
  // bir necha millisekundda javob bergani uchun oqimdan foyda yöq.
  htmlLimitedBots: /.*/,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default createNextIntlPlugin("./src/shared/i18n/request.ts")(nextConfig);
