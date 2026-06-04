import { describe, it, expect } from "vitest";
import BlockRenderer from "@/cms/BlockRenderer.vue";
import type { StreamedBlock } from "@/cms/schema";
import { mount, flushPromises } from "./mount";
import { expectNoA11yViolations } from "./axe";

describe("BlockRenderer", () => {
  it("dispatches each block to its registered component", async () => {
    const blocks: StreamedBlock[] = [
      { type: "richtext", markdown: "intro prose" },
      { type: "table", headers: ["A"], rows: [["1"]] },
    ];
    const rendered = mount(BlockRenderer, { blocks });
    await flushPromises();

    expect(rendered.text()).toContain("intro prose");
    expect(rendered.exists("table")).toBe(true);
  });

  it("falls back to UnknownBlock for an unregistered type", () => {
    const rendered = mount(BlockRenderer, { blocks: [{ type: "carousel" }] });
    expect(rendered.text()).toContain("carousel");
  });

  it("skips partially-streamed blocks that have no type yet", () => {
    // While streaming, the trailing block often arrives without a `type`.
    const rendered = mount(BlockRenderer, {
      blocks: [{ markdown: "no type yet" }],
    });
    expect(rendered.text()).not.toContain("no type yet");
  });

  it("has no accessibility violations across mixed blocks", async () => {
    const rendered = mount(BlockRenderer, {
      blocks: [
        { type: "richtext", markdown: "Some prose." },
        { type: "alert", variant: "tip", markdown: "A tip." },
        { type: "table", headers: ["A", "B"], rows: [["1", "2"]] },
      ],
    });
    await flushPromises();
    await expectNoA11yViolations(rendered);
  });
});
