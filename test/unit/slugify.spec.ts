import { describe, it, expect } from "vitest";
import { slugifyStr, slugifyAll } from "@/utils/slugify";

describe("slugifyStr", () => {
  it("lowercases and hyphenates Latin strings", () => {
    expect(slugifyStr("E2E Testing")).toBe("e2e-testing");
    expect(slugifyStr("Hello World")).toBe("hello-world");
  });

  it("preserves non-Latin characters via kebabcase", () => {
    // Latin slugify would strip these; the hybrid path keeps them.
    expect(slugifyStr("日本語 タグ")).toContain("日本語");
  });

  it("collapses repeated separators", () => {
    expect(slugifyStr("a  --  b")).toBe("a-b");
  });
});

describe("slugifyAll", () => {
  it("slugifies every entry", () => {
    expect(slugifyAll(["One Tag", "Two Tags"])).toEqual(["one-tag", "two-tags"]);
  });
});
