import { describe, it, expect } from "vitest";
import {
  blockSchema,
  generatedPostSchema,
  richTextBlockSchema,
  mermaidBlockSchema,
  alertBlockSchema,
  tableBlockSchema,
  type Block,
  type BlockType,
} from "@/cms/schema";

/**
 * The block schema is the single source of truth shared by the server (to
 * constrain the model) and the client (to type the renderer). If it drifts,
 * everything downstream breaks silently — so it gets the most direct tests.
 */
describe("blockSchema (discriminated union)", () => {
  it("accepts a well-formed richtext block", () => {
    const result = blockSchema.safeParse({
      type: "richtext",
      markdown: "# Hello\n\nSome **prose**.",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an unknown block type", () => {
    const result = blockSchema.safeParse({ type: "carousel", images: [] });
    expect(result.success).toBe(false);
  });

  it("rejects a block missing its discriminant", () => {
    const result = blockSchema.safeParse({ markdown: "no type field" });
    expect(result.success).toBe(false);
  });

  it("validates richtext blocks via their individual schema", () => {
    expect(richTextBlockSchema.safeParse({ type: "richtext", markdown: "hi" }).success).toBe(true);
    expect(richTextBlockSchema.safeParse({ type: "richtext" }).success).toBe(false);
  });

  it("requires mermaid blocks to carry source code", () => {
    expect(
      mermaidBlockSchema.safeParse({ type: "mermaid", code: "flowchart LR\n A-->B" }).success,
    ).toBe(true);
    expect(mermaidBlockSchema.safeParse({ type: "mermaid" }).success).toBe(false);
  });

  it("infers a usable Block union type", () => {
    // Type-level smoke test that the exported types stay wired to the schema.
    const block: Block = { type: "richtext", markdown: "x" };
    const type: BlockType = block.type;
    expect(type).toBe("richtext");
  });

  it("requires alert blocks to carry a valid variant", () => {
    expect(
      alertBlockSchema.safeParse({
        type: "alert",
        variant: "explode",
        markdown: "boom",
      }).success,
    ).toBe(false);

    expect(
      alertBlockSchema.safeParse({
        type: "alert",
        variant: "warning",
        markdown: "careful",
      }).success,
    ).toBe(true);
  });

  it("treats the alert title as optional", () => {
    const result = alertBlockSchema.safeParse({
      type: "alert",
      variant: "note",
      markdown: "body only",
    });
    expect(result.success).toBe(true);
  });

  it("models table rows as arrays of cell strings", () => {
    const ok = tableBlockSchema.safeParse({
      type: "table",
      headers: ["A", "B"],
      rows: [
        ["1", "2"],
        ["3", "4"],
      ],
    });
    expect(ok.success).toBe(true);

    const bad = tableBlockSchema.safeParse({
      type: "table",
      headers: ["A"],
      rows: [[1, 2]],
    });
    expect(bad.success).toBe(false);
  });
});

describe("generatedPostSchema", () => {
  it("accepts a post with between 1 and 20 blocks", () => {
    const result = generatedPostSchema.safeParse({
      title: "A post",
      blocks: [{ type: "richtext", markdown: "hi" }],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a post with no blocks", () => {
    const result = generatedPostSchema.safeParse({ title: "Empty", blocks: [] });
    expect(result.success).toBe(false);
  });

  it("rejects a post with more than 20 blocks", () => {
    const blocks = Array.from({ length: 21 }, () => ({
      type: "richtext" as const,
      markdown: "x",
    }));
    const result = generatedPostSchema.safeParse({ title: "Too long", blocks });
    expect(result.success).toBe(false);
  });

  it("rejects a post whose title is missing", () => {
    const result = generatedPostSchema.safeParse({
      blocks: [{ type: "richtext", markdown: "hi" }],
    });
    expect(result.success).toBe(false);
  });
});
