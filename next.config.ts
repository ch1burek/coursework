import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Курсовий проєкт повністю динамічний: усі кабінети читають сесію та БД
  // на кожен запит, тому кешування компонентів вимкнено.
  cacheComponents: false,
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
