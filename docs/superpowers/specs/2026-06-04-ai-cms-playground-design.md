# AI CMS Playground — Design

**Date:** 2026-06-04
**Status:** Approved (design); pending implementation plan

## Summary

Add an "AI CMS playground" to the otherwise-static AstroPaper blog: a single page
where a user types a prompt and an AI model generates a blog post **on the fly**,
streamed in and rendered live from a constrained set of typed content blocks
(rich text, mermaid diagram, alert/callout, table).

This is a port of the Frontend Nation 2026 demo
(["AI UX is just CMS design all over again"](https://github.com/rijkvanzanten/frontend-nation-2026))
into this Astro project, with the AI call moved **server-side** so the API key
stays secret — explicitly fixing the demo's "don't expose keys in frontend code"
caveat.

The generated posts are **ephemeral**: rendered live, never persisted. The value
is demonstrating the pattern (structured content model + block registry +
validation + graceful fallback), not building a production CMS.

## Decisions (locked during brainstorming)

| Decision | Choice | Rationale |
|---|---|---|
| Lifecycle | Ephemeral preview only | Closest to the talk; no DB/persistence |
| Content model | Block-JSON (demo-style) | Most faithful to the "CMS block registry" thesis; strong validation + fallbacks |
| UI framework | Vue island (`@astrojs/vue`) | Reuse the talk's exact component shapes; fastest path |
| Block types | RichText, Mermaid, Alert, Table (+ post title) | The "different things included" the user asked for |
| Streaming | Stream blocks live | "Building before your eyes" demo UX |
| Provider | Anthropic Claude via `@ai-sdk/anthropic` | Strong structured/JSON output |
| Playground route | `/cms` | Default; simple |
| Tests | One small vitest on `schema.ts` | Guards the core contract; rest of repo stays test-light |

## Layout

The `/cms` page is a chat-style workspace (v0/bolt-style), chosen during review:

- The site header/footer stay. The generated **blog post renders in a centered
  reading column** in the main area.
- A **collapsible chat drawer docks on the right** (sticky, full-height, scrolls
  internally) holding the conversation log + prompt input + Generate/Stop.
- A toggle opens/closes the drawer. **Closed → the post takes full reading width**
  (looks like a normal post) and a floating "💬 Chat" button appears. **Open →**
  the drawer docks right and the post reflows into the remaining space (push, not
  overlay) on desktop; on mobile it's a fixed overlay with a backdrop.
- The chat log records each prompt as a user bubble and each generation as an
  "⚙ Generated N blocks" assistant reply; conversation persists across open/close.

## Architecture overview

- The blog stays **100% static** except for two opted-in routes:
  - `src/pages/api/generate-post.ts` — on-demand server endpoint (`prerender = false`).
  - `src/pages/cms.astro` — the playground page (static shell hosting a Vue island).
- On-demand rendering requires a **server adapter**: add `@astrojs/vercel`
  (`npx astro add vercel`). Per-route `export const prerender = false` keeps the
  rest of the site prerendered. Works locally in `astro dev` with no deploy.
- The AI model is called **only server-side**; `ANTHROPIC_API_KEY` is a secret
  server env var (NOT a `PUBLIC_`/`VITE_` variable).

### Known constraint

The AI SDK's `experimental_useObject` streaming hook is **React-only** — there is
no official Vue equivalent. The Vue side therefore uses a small custom composable
(`useStreamedPost.ts`) that POSTs to the endpoint, reads the streamed text, and
runs the SDK's `parsePartialJson` helper to produce a reactive, progressively
populated object.

## Module layout

Self-contained block system under `src/cms/`:

```
src/cms/
  schema.ts              # Zod: GeneratedPost = { title, blocks: Block[] };
                         #   Block = discriminated union on `type`
                         #   (richtext | mermaid | alert | table)
                         # SHARED by server (Output.object) and client (validation/types)
  useStreamedPost.ts     # Vue composable: POST → read stream → parsePartialJson
                         #   → reactive { post, isLoading, error, stop() }
  BlockRenderer.vue      # maps block.type → component, with UnknownBlock fallback
  AuthoringPanel.vue     # prompt textarea + Generate/Stop buttons; drives composable
  blocks/
    RichText.vue         # markdown via @comark/vue (like the demo)
    Mermaid.vue          # renders mermaid source → SVG client-side
    Alert.vue            # note/tip/warning/danger callout (icon + colored styling)
    Table.vue            # { headers, rows } → styled responsive table
    UnknownBlock.vue     # fallback for unknown/invalid block types

src/pages/api/generate-post.ts   # prerender=false; streamText + Output.object(schema)
                                 #   via @ai-sdk/anthropic; returns streaming Response
src/pages/cms.astro              # blog layout + <AuthoringPanel client:load />
```

`schema.ts` is the **single source of truth** for the block contract, imported by
both the server route and the client components.

## Data flow

```
prompt
  → POST /api/generate-post  { prompt }
  → streamText({ model: anthropic(MODEL), output: Output.object({ schema }) })
  → partial JSON streamed back to the client
  → useStreamedPost runs parsePartialJson on accumulated text → reactive `post`
  → BlockRenderer renders blocks live as they arrive
  → each block component renders:
       RichText → markdown,  Mermaid → SVG,  Alert → callout box,  Table → table
```

Blocks appear progressively as the model emits them.

## Block schema (shape)

`schema.ts` defines (final field names settled during implementation):

- `GeneratedPost`: `{ title: string, blocks: Block[] }`
- `Block` — discriminated union on `type`:
  - `{ type: "richtext", markdown: string }`
  - `{ type: "mermaid", code: string, caption?: string }`
  - `{ type: "alert", variant: "note" | "tip" | "warning" | "danger", title?: string, markdown: string }`
  - `{ type: "table", headers: string[], rows: string[][], caption?: string }`

Each block field uses `.describe(...)` to guide the model (as in the demo's
per-block schema files).

## Error handling & resilience (the thesis in action)

- **Unknown / invalid block type** → `UnknownBlock` fallback instead of crashing.
  This *is* the talk's point about constrained primitives + graceful fallback.
- **Partial trailing block** during streaming → rendered only once it has enough
  fields parsed; otherwise a skeleton/placeholder.
- **Mermaid parse error** → show the raw code + a small error notice; never blow
  up the page.
- **Server**: validate request body (non-empty `prompt`); missing key / model
  error → 500 with a readable message.
- **Stop** button aborts the in-flight request via `AbortController`.

## Dependencies to add

`vue`, `@astrojs/vue`, `@astrojs/vercel`, `ai` (v7), `@ai-sdk/anthropic`, `zod`,
`@comark/vue`, `mermaid`.

Env: `ANTHROPIC_API_KEY` (server secret), optional `ANTHROPIC_MODEL` with a sane
default.

## Testing

- No automated tests (per user direction). `astro check` remains the
  type-correctness gate (already part of `pnpm build`).
- Verify the live streaming flow in a real browser with `agent-browser`.

## Out of scope (YAGNI)

No persistence, no auth, no block editing/reordering, no SiteHero/FeatureGrid/
BadgeCloud/CallToAction blocks from the demo, no AI Gateway. Pure ephemeral
generate-and-render.
