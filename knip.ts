import type { KnipConfig } from "knip";

/**
 * Dead-code & dependency hygiene (layer 11).
 *
 * Astro's config and pages are auto-detected; listed here are the entry points
 * Knip can't infer: glob-loaded modules, Vue islands, and test files.
 */
const config: KnipConfig = {
  entry: [
    "astro-paper.config.ts",
    "src/cms/**/*.vue",
    "src/i18n/lang/**/*.ts", // loaded via import.meta.glob in src/i18n/index.ts
    "test/**/*.{test,spec}.ts",
  ],
  project: ["src/**/*.{ts,vue,astro}", "test/**/*.ts"],
  ignoreDependencies: [
    // Oxlint plugins are loaded by name from vite.config.ts, not imported.
    "@e18e/eslint-plugin",
    "eslint-plugin-regexp",
    // Tailwind is wired through @tailwindcss/vite + CSS @import, invisible to knip.
    "tailwindcss",
    "@tailwindcss/typography",
  ],
};

export default config;
