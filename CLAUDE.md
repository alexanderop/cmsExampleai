# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

AstroPaper v6 — a minimal, SEO-friendly Astro blog theme. Static-site, content-driven, no backend. Requires Node `>=22.12.0`.

## Commands

```bash
pnpm dev            # local dev server (astro dev)
pnpm build          # astro check (typecheck) → astro build → pagefind index → copy index to public/
pnpm preview        # preview the production build
pnpm sync           # regenerate astro:content types after editing collections/config

# Quality pipeline (see docs/quality-pipeline.md)
pnpm check          # typecheck + lint + astro-lint + format-check + knip (no tests)
pnpm test           # Vitest: unit (node) + component (real Chromium) projects
pnpm test:unit      # unit project only
pnpm test:component # component project only (Vitest browser mode)
pnpm test:e2e       # Playwright: hydration, CMS flow, a11y (light + dark)
pnpm test:a11y      # Playwright a11y audits only
pnpm lint           # vp lint (Oxlint) for js/ts/vue
pnpm lint:astro     # eslint . (.astro only — Oxlint can't parse .astro yet)
pnpm format         # vp fmt (Oxfmt) for js/ts/vue + prettier for .astro
pnpm knip           # dead-code / unused-dependency check
pnpm hooks:install  # (re)install the Vite+ pre-commit hook
```

The toolchain is **Vite+** (`vp`): Oxlint + Oxfmt + Vitest behind one CLI, configured in `vite.config.ts`. Astro keeps its own `astro build` / `astro dev` / `astro check` — Vite+ does **not** build the app, only the checks around it. `astro check` is the type gate (also part of `build`). The Pagefind search index only exists after a full `build`; search will not work in `dev`.

A pre-commit hook (`.vite-hooks/pre-commit` → `vp staged`) lint-fixes and formats staged files; it installs automatically via the `prepare` script on `pnpm install`.

## Configuration architecture

Config flows through three layers — edit the first, never the others:

1. **`astro-paper.config.ts`** (repo root) — the user-facing config. Site metadata, post pagination, feature toggles, socials, share links. **This is the file to edit for site behavior.**
2. **`src/config.ts`** — resolves the user config, applies defaults, and merges env (`PUBLIC_GOOGLE_SITE_VERIFICATION`). Exposes the fully-typed `ResolvedAstroPaperConfig`. Everything in the codebase imports config from here (`@/config`), not from the root file.
3. **`src/types/config.ts`** — the config schema and `defineAstroPaperConfig` helper.

Feature flags in config gate real behavior at build time (e.g. `features.dynamicOgImage` controls whether `getStaticPaths` emits OG routes; `features.showArchives` filters the sitemap). Check the relevant flag when touching those code paths.

## Content collections

Defined in `src/content.config.ts`. Two collections, both using Astro's `glob` loader:

- **`posts`** — `src/content/posts/**`, pattern `**/[^_]*.{md,mdx}`. Frontmatter schema requires `title`, `description`, `pubDatetime`; supports `draft`, `featured`, `tags`, `ogImage`, `modDatetime`, `canonicalURL`, `timezone`, `hideEditPost`.
- **`pages`** — `src/content/pages/**` (e.g. `about.md`).

The `[^_]` glob means **files/folders prefixed with `_` are excluded from the build** — used for `_color-schemes/`, `_releases/`, and asset folders. Subdirectory names under `posts/` become part of the post URL. After changing the schema or config, run `pnpm sync` so `astro:content` types stay accurate.

## Routing & key code paths

- Routes live in `src/pages/`. Dynamic post routes are under `src/pages/posts/[...slug]/`; route-private components/helpers use the `_components/` and `_utils/` convention (underscore = not a route).
- **Dynamic OG images** are generated with Satori + Sharp: `src/pages/posts/[...slug]/index.png.ts` (per-post) and `src/pages/og.png.ts` (site default). They render only for non-draft posts without an explicit `ogImage`, and only when `features.dynamicOgImage` is on.
- Generated endpoints: `rss.xml.ts`, `robots.txt.ts`, `og.png.ts`.
- Post querying/filtering utilities live in `src/utils/` — `getSortedPosts`, `postFilter` (handles drafts + `scheduledPostMargin`), `getUniqueTags`, `getPostPaths`. Reuse these rather than re-querying collections directly.

## Conventions

- **Path alias:** `@/*` → `src/*`, plus `@/astro-paper.config`. Defined in `tsconfig.json`.
- TypeScript is `astro/tsconfigs/strict`.
- Markdown pipeline (in `astro.config.ts`): remark-toc + remark-collapse (collapses a "Table of contents" heading), and Shiki with custom transformers including `src/utils/transformers/fileName.ts` plus notation diff/highlight transformers — code fences support `// [!code highlight]`, `// [!code ++]`, etc.
- i18n strings live in `src/i18n/lang/` (currently `en.ts`); `src/i18n/index.ts` exposes the translation helpers. Only `en` is configured as a locale.
- This project ships an `add-note` skill for creating book/article/video/podcast review posts — prefer it when asked to "add a note".
