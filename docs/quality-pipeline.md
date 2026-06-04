# Quality pipeline & testing strategy

A local-first quality pipeline for this Astro + Vue-islands project, modelled on
[npmx.dev](https://github.com/npmx-dev/npmx.dev)'s setup and adapted to Astro.
Everything runs on a laptop — no GitHub Actions required.

## Toolchain: Vite+

The lint/format/test toolchain is **[Vite+](https://viteplus.dev/)** (`vp`), which
bundles Oxlint, Oxfmt, and Vitest behind one CLI. It is configured in a single
file, `vite.config.ts`.

Astro owns the **app** (`astro dev` / `astro build` / `astro check`). Vite+ owns
the **checks** around it. The two configs don't collide: Astro reads
`astro.config.ts`, Vite+ reads `vite.config.ts`.

`.astro` files are the one gap — Oxlint/Oxfmt can't parse them yet, so ESLint
(`eslint-plugin-astro`) lints them via `pnpm lint:astro` and Prettier formats
them. Everything else (`.ts`/`.js`/`.vue`) goes through `vp`.

## The testing pyramid

Three Vitest/Playwright layers, cheapest first:

| Layer | Where | What | Run with |
| --- | --- | --- | --- |
| **Unit** | `test/unit/` (node) | Zod schema contract, the `useStreamedPost` streaming composable, `slugify`, and the a11y-coverage meta-test | `pnpm test:unit` |
| **Component** | `test/component/` (real Chromium via Vitest browser mode) | Each Vue island block (`RichText`, `Alert`, `Table`, `Mermaid`, `UnknownBlock`, `BlockRenderer`) gets a behaviour test **and** an `axe-core` accessibility audit | `pnpm test:component` |
| **E2E** | `test/e2e/` (Playwright) | The CMS generate→stream→render journey, hydration guards, and full-page a11y audits in light **and** dark | `pnpm test:e2e` |

### Why these choices

- **Component tests run in a real browser** (Vitest browser mode + Playwright
  provider), not jsdom — so `Mermaid`'s dynamic SVG render, focus, and layout
  behave like production. Components are mounted with a tiny `createApp` helper
  (`test/component/mount.ts`) instead of `@vue/test-utils`, which Vite+'s alpha
  Rolldown optimizer can't pre-bundle yet.
- **E2E runs against `astro dev`**, not `astro preview`: the Vercel adapter has
  no local preview server for on-demand routes, and `/api/generate-post` is
  `prerender = false`. The server is launched with `ANTHROPIC_API_KEY` forced
  empty, so the endpoint streams its **deterministic hardcoded example** — real
  streaming wiring, zero external calls, reproducible runs.
- **Hydration & CSP fixtures** (`test/e2e/fixtures.ts`) listen on the console
  and fail a test on any Vue hydration mismatch or CSP violation — the most
  common silent island regressions. A third fixture aborts any browser request
  to `*.anthropic.com` as a safety net.
- **Accessibility is checked at two levels**: per-component (`axe` in the
  component layer) and full-page in both colour schemes (`@axe-core/playwright`
  in `test/e2e/a11y.spec.ts`). The meta-test
  `test/unit/a11y-component-coverage.spec.ts` fails if a new `src/cms` component
  is added without an a11y test (or an explicit skip with justification).

## Static analysis & hygiene

- **`vp lint`** — Oxlint with the `regexp` and `@e18e` plugins for correctness
  and small performance lints the type system misses.
- **`knip`** — unused files, exports, and dependencies (`knip.ts`).
- **`pnpm-workspace.yaml`** — supply-chain hardening: `minimumReleaseAge: 1440`
  (24h quarantine on new versions), `blockExoticSubdeps`, blocked lifecycle
  scripts. First-party framework scopes (Astro, Vercel, Vite+) are exempted via
  `minimumReleaseAgeExclude` because this repo tracks them at head.

## Where each check runs

| Stage | What runs |
| --- | --- |
| Editor | Oxlint LSP, Vitest watch (`pnpm test:watch`) |
| Pre-commit (`.vite-hooks/pre-commit`) | `vp staged` — lint-fix + format on staged files only |
| Before push (manual) | `pnpm check && pnpm test && pnpm test:e2e` |

## Known gaps / follow-ups

- **Pre-existing a11y debt outside this branch.** The full-page a11y audit is
  scoped to `/` and `/cms`. `/posts` and `/tags` currently fail axe's
  `link-in-text-block` rule (post-list links not distinguishable without
  colour). Fix the theme's list-link styles, then add those routes to
  `PAGES` in `test/e2e/a11y.spec.ts`.
- **Formatting migration.** `src` was reformatted to Oxfmt. Any file still on
  the old style gets migrated automatically the next time it's touched (the
  pre-commit hook formats staged files).
- **Lighthouse performance** is intentionally omitted: it's meaningless against
  `astro dev`, and the Vercel adapter has no local preview. Run it against a
  real preview deploy if/when needed.
- **Contract testing** is skipped — the app owns both ends of the one API and
  ships as a single unit, so E2E covers that boundary.
