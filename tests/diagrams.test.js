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
    expect(kinds.size).toBe(13);
    for (const kind of kinds) {
      const key = kind.includes("-") ? '"' + kind + '"' : kind;
      expect(component).toContain(key + ": {");
    }
    expect(component.match(/source: `flowchart /g)).toHaveLength(kinds.size);
    expect(component).toContain("pele.mount(containerRef.current, diagram.source)");
    expect(component).not.toContain("function Arrow");
  });

  test("every diagram concept carries a title, caption and concept-specific labels", function () {
    const component = readFileSync(new URL("../src/components/MemoryDiagram.jsx", import.meta.url), "utf8");
    let diagramConcepts = 0;
    for (const lesson of LESSONS) {
      for (const concept of lesson.concepts) {
        if (!concept.diagram) continue;
        diagramConcepts += 1;
        const label = "Lesson " + lesson.id + " " + concept.heading;
        expect(concept.diagramTitle.length, label).toBeGreaterThan(10);
        expect(concept.diagramCaption.length, label).toBeGreaterThan(40);
        expect(concept.diagramLabels.length, label).toBeGreaterThanOrEqual(2);
        // The component defaults must agree with the concept data, so
        // the diagram is self-contained even before the UI passes the
        // optional title/caption/labels props through.
        expect(component).toContain(concept.diagramTitle);
        expect(component).toContain(concept.diagramCaption);
      }
    }
    expect(diagramConcepts).toBe(13);
  });

  test("fullscreen shows the diagram title and zoom changes real layout size", function () {
    const component = readFileSync(new URL("../src/components/MemoryDiagram.jsx", import.meta.url), "utf8");
    expect(component).toContain("Diagram full screen: \" + diagramTitle");
    expect(component).toContain('width: zoom === 1 ? "min(1100px, 100%)"');
    // Transform scale clips because scroll extent does not grow.
    expect(component).not.toContain("scale(");
    expect(component).toContain("previouslyFocused.focus()");
  });
});
