import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const securityHeaders = {
  // Brauzer saytni bir yil davomida faqat HTTPS orqali ochadi.
  "Strict-Transport-Security": "max-age=31536000",
  // Begona sayt medaily'ni öz ichida ochib, tugmalarini aldab bostira olmaydi.
  "Content-Security-Policy":
    "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), geolocation=(), microphone=()",
};

const nextConfig: NextConfig = {
  // Docker uchun: faqat kerakli fayllar bilan mustaqil server yig'iladi.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  headers: () => [
    {
      source: "/:path*",
      headers: Object.entries(securityHeaders).map(([key, value]) => ({
        key,
        value,
      })),
    },
  ],
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default createNextIntlPlugin("./src/shared/i18n/request.ts")(nextConfig);
