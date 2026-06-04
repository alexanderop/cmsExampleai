import { describe, it, expect, vi } from "vitest";
import Mermaid from "@/cms/blocks/Mermaid.vue";
import { mount, flushPromises } from "./mount";
import { expectNoA11yViolations } from "./axe";

describe("Mermaid", () => {
  it("renders an SVG once the diagram source parses", async () => {
    const diagram = mount(Mermaid, { code: "flowchart LR\n  A --> B" });
    // Dynamic import of mermaid + render is async; poll until the SVG lands.
    await vi.waitFor(() => expect(diagram.exists("svg")).toBe(true), {
      timeout: 5000,
    });
  });

  it("shows the raw source while the diagram is still invalid", async () => {
    const diagram = mount(Mermaid, { code: "flowchart LR\n  A --" });
    await vi.waitFor(() => expect(diagram.exists("pre")).toBe(true), {
      timeout: 5000,
    });
    expect(diagram.exists("svg")).toBe(false);
  });

  it("renders an optional caption", async () => {
    const diagram = mount(Mermaid, {
      code: "flowchart LR\n  A --> B",
      caption: "A flow",
    });
    await flushPromises();
    expect(diagram.find("figcaption")?.textContent).toBe("A flow");
  });

  it("has no accessibility violations", async () => {
    const diagram = mount(Mermaid, {
      code: "flowchart LR\n  A --> B",
      caption: "A flow",
    });
    await vi.waitFor(() => expect(diagram.exists("svg")).toBe(true), {
      timeout: 5000,
    });
    await expectNoA11yViolations(diagram);
  });
});
