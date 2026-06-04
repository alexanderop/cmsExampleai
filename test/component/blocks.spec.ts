import { describe, it, expect } from "vitest";
import Alert from "@/cms/blocks/Alert.vue";
import Table from "@/cms/blocks/Table.vue";
import RichText from "@/cms/blocks/RichText.vue";
import UnknownBlock from "@/cms/blocks/UnknownBlock.vue";
import { mount, flushPromises } from "./mount";
import { expectNoA11yViolations } from "./axe";

/**
 * Component tests — the Vue island blocks mounted in a real Chromium.
 * Every block gets a behaviour assertion plus an axe accessibility audit.
 * Keep this in sync with test/unit/a11y-component-coverage.spec.ts.
 */

describe("RichText", () => {
  it("renders markdown prose", async () => {
    const block = mount(RichText, { markdown: "# Title\n\nHello **world**" });
    await flushPromises();
    expect(block.text()).toContain("world");
  });

  it("has no accessibility violations", async () => {
    const block = mount(RichText, { markdown: "Just some prose." });
    await flushPromises();
    await expectNoA11yViolations(block);
  });
});

describe("Alert", () => {
  it("falls back to the 'note' heading when no title or variant is given", async () => {
    const block = mount(Alert, { markdown: "body" });
    await flushPromises();
    expect(block.text()).toContain("Note");
  });

  it("uses the explicit title when provided", async () => {
    const block = mount(Alert, {
      variant: "tip",
      title: "Heads up",
      markdown: "body",
    });
    await flushPromises();
    expect(block.text()).toContain("Heads up");
  });

  it("hides the decorative icon from assistive tech", async () => {
    const block = mount(Alert, { variant: "warning", markdown: "careful" });
    await flushPromises();
    expect(block.exists('[aria-hidden="true"]')).toBe(true);
  });

  it("has no accessibility violations", async () => {
    const block = mount(Alert, {
      variant: "danger",
      title: "Stop",
      markdown: "Do not proceed.",
    });
    await flushPromises();
    await expectNoA11yViolations(block);
  });
});

describe("Table", () => {
  it("renders headers and rows", () => {
    const block = mount(Table, {
      headers: ["Name", "Role"],
      rows: [["Ada", "Engineer"]],
    });
    expect(block.findAll("th")).toHaveLength(2);
    expect(block.findAll("tbody tr")).toHaveLength(1);
    expect(block.text()).toContain("Ada");
  });

  it("renders an optional caption", () => {
    const block = mount(Table, {
      headers: ["A"],
      rows: [["1"]],
      caption: "My table",
    });
    expect(block.find("figcaption")?.textContent).toBe("My table");
  });

  it("has no accessibility violations", async () => {
    const block = mount(Table, {
      headers: ["Block", "Purpose"],
      rows: [
        ["richtext", "Prose"],
        ["table", "Data"],
      ],
      caption: "The block registry.",
    });
    await expectNoA11yViolations(block);
  });
});

describe("UnknownBlock", () => {
  it("names the unsupported type", () => {
    const block = mount(UnknownBlock, { type: "carousel" });
    expect(block.text()).toContain("carousel");
  });

  it("has no accessibility violations", async () => {
    const block = mount(UnknownBlock, { type: "carousel" });
    await expectNoA11yViolations(block);
  });
});
