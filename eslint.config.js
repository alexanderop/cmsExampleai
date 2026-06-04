import eslintPluginAstro from "eslint-plugin-astro";
import tsParser from "@typescript-eslint/parser";

// Oxlint (via `vp lint`) is the primary linter for .ts/.tsx/.js/.vue.
// ESLint is kept ONLY for .astro files, which Oxlint can't parse yet — run it
// via `pnpm lint:astro`.
export default [
  ...eslintPluginAstro.configs.recommended,
  {
    files: ["**/*.astro"],
    languageOptions: {
      parserOptions: {
        parser: tsParser,
      },
    },
  },
  {
    ignores: [
      "**/*.{ts,tsx,js,mjs,cjs,vue}",
      "dist/**",
      ".astro/**",
      ".vercel/**",
      "test/**",
      "public/pagefind/**",
    ],
  },
];
