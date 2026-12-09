import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // Без nonce не можна обмежити script-src, тому захищаємо лише те,
  // що не ламає Next.js: вбудовування у фрейм, base і цілі форм.
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  },
];

const nextConfig: NextConfig = {
  // Курсовий проєкт повністю динамічний: усі кабінети читають сесію та БД
  // на кожен запит, тому кешування компонентів вимкнено.
  cacheComponents: false,
  poweredByHeader: false,
  // Індикатор розробки перекриває кут бічного меню в кабінетах.
  devIndicators: false,
  // Prisma генерує клієнт у `src/generated/prisma` разом із нативним
  // двигуном запитів (.node). Явно додаємо цей каталог у трасування
  // serverless-функцій, інакше на Vercel двигун може не потрапити в бандл
  // і сторінки падатимуть із помилкою ініціалізації Prisma.
  outputFileTracingIncludes: {
    "/*": ["./src/generated/prisma/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
