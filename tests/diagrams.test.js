import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { LESSONS } from "../src/data/lessons.js";

describe("memory diagrams", function () {
  test("every lesson diagram is a Mermaid flowchart rendered by Pele", function () {
    const component = readFileSync(new URL("../src/components/MemoryDiagram.jsx", import.meta.url), "utf8");
    const kinds = new Set();
    for (const lesson of LESSONS) {
      for (const concept of lesson.concepts) {
        if (concept.diagram) kinds.add(concept.diagram);
      }
    }
    expect(kinds.size).toBe(10);
    for (const kind of kinds) {
      const key = kind.includes("-") ? '"' + kind + '"' : kind;
      expect(component).toContain(key + ": {");
    }
    expect(component.match(/source: `flowchart /g)).toHaveLength(kinds.size);
    expect(component).toContain("pele.mount(containerRef.current, diagram.source)");
    expect(component).not.toContain("function Arrow");
  });
});
