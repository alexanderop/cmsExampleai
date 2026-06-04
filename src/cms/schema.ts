import { z } from "zod";

/**
 * The block contract shared by the server (to constrain the model via
 * `Output.object`) and the client (to type the renderer). This is the single
 * source of truth for what an AI-generated post is allowed to contain.
 *
 * Each block is a small, known primitive. The frontend owns how every block
 * renders; the model only supplies structured data — the core idea from the
 * "AI UX is just CMS design all over again" talk.
 */

export const richTextBlockSchema = z.object({
  type: z.literal("richtext"),
  markdown: z
    .string()
    .describe(
      "Prose content in GitHub-flavored Markdown: headings, paragraphs, lists, links, inline code, blockquotes. The backbone of the post.",
    ),
});

export const mermaidBlockSchema = z.object({
  type: z.literal("mermaid"),
  code: z
    .string()
    .describe(
      "Valid Mermaid diagram source (e.g. `flowchart TD` or `sequenceDiagram`). Do NOT wrap it in Markdown code fences.",
    ),
  caption: z.string().optional().describe("Optional short caption shown beneath the diagram."),
});

export const alertBlockSchema = z.object({
  type: z.literal("alert"),
  variant: z
    .enum(["note", "tip", "warning", "danger"])
    .describe("Severity/style of the callout box."),
  title: z.string().optional().describe("Optional bold heading for the callout."),
  markdown: z.string().describe("Callout body as Markdown."),
});

export const tableBlockSchema = z.object({
  type: z.literal("table"),
  headers: z.array(z.string()).describe("Column header labels."),
  rows: z
    .array(z.array(z.string()))
    .describe(
      "Row data. Each row is an array of cell strings with exactly one entry per header, in the same column order.",
    ),
  caption: z.string().optional().describe("Optional table caption."),
});

export const blockSchema = z.discriminatedUnion("type", [
  richTextBlockSchema,
  mermaidBlockSchema,
  alertBlockSchema,
  tableBlockSchema,
]);

export const generatedPostSchema = z.object({
  title: z.string().describe("The blog post title."),
  blocks: z
    .array(blockSchema)
    .min(1)
    .max(20)
    .describe("Ordered content blocks that make up the post body."),
});

export type Block = z.infer<typeof blockSchema>;
export type BlockType = Block["type"];
export type GeneratedPost = z.infer<typeof generatedPostSchema>;

/**
 * While streaming, blocks arrive partially formed — a block may have a `type`
 * but not yet its body, and the trailing block may be incomplete. The renderer
 * works against these loose shapes and degrades gracefully.
 */
export type StreamedBlock = { type?: string } & Record<string, unknown>;
export type StreamedPost = { title?: string; blocks?: StreamedBlock[] };
