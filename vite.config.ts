import { defineConfig } from "vite-plus";
import vue from "@vitejs/plugin-vue";
import { playwright } from "vite-plus/test/browser-playwright";

const rootDir = import.meta.dirname;

/**
 * Vite+ config — the toolchain layer of the quality pipeline.
 *
 * Astro keeps ownership of the app: `astro dev` / `astro build` / `astro check`
 * stay the build + typecheck commands (see package.json). Vite+ owns the
 * *checks* around it:
 *   - `vp lint`  → Oxlint (with the regexp + e18e plugins)
 *   - `vp fmt`   → Oxfmt
 *   - `vp test`  → Vitest, split into a `unit` (node) and `component` (real
 *                  browser via Playwright) project — the bottom two layers of
 *                  the testing pyramid. End-to-end lives in Playwright proper
 *                  (playwright.config.ts), run against `astro preview`.
 *
 * Modelled on npmx.dev's setup, adapted for an Astro + Vue-islands codebase.
 */
export default defineConfig({
  run: {
    tasks: {
      knip: {
        command: "knip",
      },
    },
  },

  lint: {
    plugins: ["typescript", "oxc", "vue"],
    jsPlugins: ["@e18e/eslint-plugin", "eslint-plugin-regexp"],
    categories: {
      correctness: "error",
      suspicious: "warn",
      perf: "warn",
    },
    rules: {
      "no-console": "error",
      // Reading a stream is inherently sequential — awaiting in the loop is correct.
      "no-await-in-loop": "off",
      // Intentional throughout this codebase: the slugify ASCII-range check and
      // the `window.__theme` / `__raw` interop globals.
      "no-control-regex": "off",
      "no-underscore-dangle": "off",
      // e18e — small performance lints that compound across the codebase.
      "e18e/prefer-array-from-map": "error",
      "e18e/prefer-date-now": "error",
      "e18e/prefer-regex-test": "error",
      "e18e/prefer-array-some": "error",
      // RegExp — correctness rules the type system can't see.
      "regexp/no-empty-alternative": "error",
      "regexp/no-empty-capturing-group": "error",
      "regexp/no-invalid-regexp": "error",
      "regexp/no-super-linear-backtracking": "error",
      "regexp/no-useless-backreference": "error",
      "regexp/strict": "error",
      "regexp/optimal-quantifier-concatenation": "error",
      "regexp/prefer-character-class": "warn",
    },
    overrides: [
      {
        // Server endpoints, scripts, and tooling legitimately log.
        files: ["src/pages/api/**/*", "scripts/**/*", "*.config.ts"],
        rules: {
          "no-console": "off",
        },
      },
    ],
    ignorePatterns: [
      "dist/**",
      ".astro/**",
      ".vercel/**",
      "node_modules/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "public/pagefind/**",
    ],
  },

  fmt: {
    // Match the existing Prettier defaults this repo shipped with.
    semi: true,
    singleQuote: false,
    arrowParens: "avoid",
  },

  staged: {
    // Oxlint + Oxfmt own js/ts/vue; Prettier covers .astro (Oxfmt can't yet).
    "*.{js,ts,mjs,cjs,vue}": "vp lint --fix",
    "*.{js,ts,mjs,cjs,vue,json}": "vp fmt",
    "*.astro": "prettier --write",
  },

  test: {
    projects: [
      {
        // Layer 3 — unit tests: pure functions, schemas, composables.
        // Node environment, no DOM, no browser. Fast, runs on every save.
        resolve: {
          alias: { "@": `${rootDir}/src` },
        },
        test: {
          name: "unit",
          include: ["test/unit/**/*.{test,spec}.ts"],
          environment: "node",
        },
      },
      {
        // Layer 4 — component tests: Vue island blocks mounted in a real
        // Chromium via Playwright, so hover/focus/layout/observers behave
        // like production. Accessibility (axe) assertions live here too.
        plugins: [vue()],
        resolve: {
          alias: { "@": `${rootDir}/src` },
          // Single Vue copy so @vue/test-utils and components share runtime.
          dedupe: ["vue"],
        },
        optimizeDeps: {
          include: ["vue", "axe-core"],
        },
        test: {
          name: "component",
          include: ["test/component/**/*.{test,spec}.ts"],
          setupFiles: ["test/component/setup.ts"],
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/cms/**", "src/utils/**"],
      exclude: ["**/node_modules/**", "**/*.json", "**/*.astro"],
    },
  },
});
