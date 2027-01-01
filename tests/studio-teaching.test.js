import { describe, expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  flattenTeaching,
  migrateGraph,
  mysteryPayoffs,
  remapGraph,
  teachingChecks,
} from "../src/studio/model.js";
import { TEACHING_SEED } from "../src/studio/teachingSeed.js";
import { LESSONS } from "../src/data/lessons.js";
import { MYSTERIES } from "../src/data/mysteries.js";
import { getExerciseCheck } from "../src/lib/exerciseChecks.js";

const GRAPH = JSON.parse(readFileSync(new URL("../concept-graph.json", import.meta.url), "utf8"));
const CHECKER_IDS = LESSONS.filter((l) => getExerciseCheck(l.id)).map((l) => l.id);
const OPTS = { mysteries: MYSTERIES, exerciseCheckLessonIds: CHECKER_IDS };

function counts(graph) {
  return {
    nodes: Object.keys(graph.nodes || {}).length,
    edges: (graph.edges || []).length,
    newNames: Object.values(graph.nodes || {}).reduce((acc, n) => acc + (n.newNames || []).length, 0),
    overrides: Object.keys(graph.overrides || {}).length,
  };
}

describe("graph migration v1 to v2", () => {
  const v1 = {
    version: 1,
    updatedAt: "2026-12-23T00:00:00.000Z",
    nodes: {
      "L1:0": { newNames: [{ name: "var", glossed: false }] },
      "L13:4": { newNames: [] },
    },
    overrides: { "L13:4": "consolidation" },
    edges: [{ from: "L3:4", to: "L4:1", names: ["call"] }, { from: "L5:0", to: null, names: ["orphan"] }],
    layout: { positions: { "L1:0": { x: 1, y: 2 } }, collapsedLessons: [3] },
  };

  test("preserves every id, newName, override, edge and layout entry", () => {
    const migrated = migrateGraph(v1, TEACHING_SEED);
    expect(migrated.version).toBe(2);
    expect(migrated.migratedFrom).toBe(1);
    expect(counts(migrated)).toEqual(counts(v1));
    expect(migrated.nodes).toEqual(v1.nodes);
    expect(migrated.overrides).toEqual(v1.overrides);
    expect(migrated.layout).toEqual(v1.layout);
    // Edges gain a type; from/to/names are verbatim.
    expect(migrated.edges.map(({ from, to, names }) => ({ from, to, names }))).toEqual(v1.edges);
    expect(migrated.edges.every((e) => e.kind === "uses" && e.source === "explicit")).toBe(true);
    expect(Object.keys(migrated.teaching.lessons).length).toBe(16);
    // The input is not mutated.
    expect(v1.version).toBe(1);
    expect(v1.edges[0].kind).toBeUndefined();
  });

  test("a v2 graph keeps its own teaching data and is idempotent", () => {
    const once = migrateGraph(v1, TEACHING_SEED);
    once.teaching.lessons["1"].mystery.resolvedBy = ["L1:0"];
    const twice = migrateGraph(once, TEACHING_SEED);
    expect(twice.teaching.lessons["1"].mystery.resolvedBy).toEqual(["L1:0"]);
    expect(counts(twice)).toEqual(counts(v1));
  });

  test("unsupported versions throw instead of guessing", () => {
    expect(() => migrateGraph({ version: 3 }, TEACHING_SEED)).toThrow("unsupported");
  });

  test("the shipped graph is v2 with the v1 counts intact", () => {
    expect(GRAPH.version).toBe(2);
    expect(counts(GRAPH)).toEqual({ nodes: 88, edges: 8, newNames: 122, overrides: 17 });
    expect(Object.keys(GRAPH.teaching.lessons).length).toBe(16);
    // Stale entry preserved by migration, surfaced by checks, not deleted.
    expect(GRAPH.nodes["L13:4"]).toBeDefined();
    // Symbol is taught at L14:5 (Symbol.iterator), not L13:3 (async rejection).
    const symbolEdge = GRAPH.edges.find((e) => e.from === "L7:2" && e.names.includes("Symbol"));
    expect(symbolEdge.to).toBe("L14:5");
    expect(LESSONS[13].concepts[5].heading).toContain("protocols");
  });

  test("remapGraph rewrites teaching references and reports drops", () => {
    const migrated = migrateGraph(GRAPH, TEACHING_SEED);
    const remap = new Map();
    LESSONS.forEach((lesson) => {
      lesson.concepts.forEach((_, i) => remap.set("L" + lesson.id + ":" + i, "L" + lesson.id + ":" + i));
    });
    remap.set("L1:9", "L1:2"); // pretend the resolver moved to Concept 3
    const { graph, dropped } = remapGraph(migrated, remap);
    expect(graph.teaching.lessons["1"].mystery.resolvedBy).toEqual(["L1:2"]);
    expect(graph.teaching.lessons["1"].mystery.usesNames[0].taughtBy).toBe("L1:2");
    expect(graph.teaching.lessons["1"].exercise.practises).toEqual(["L1:6", "L1:7"]);
    expect(dropped).toContain("L13:4");
    expect(graph.nodes["L13:4"]).toBeUndefined();
    expect(counts(graph).edges).toBe(8);
  });
});

describe("flattenTeaching: learner order", () => {
  const graph = migrateGraph(GRAPH, TEACHING_SEED);
  const steps = flattenTeaching(LESSONS, { ...OPTS, graph });

  test("every lesson runs Mystery, Sugar, Concepts, Exercise, Rules, Quiz, My model", () => {
    for (const lesson of LESSONS) {
      const mine = steps.filter((s) => s.lessonId === lesson.id);
      expect(mine[0].type).toBe("mystery");
      expect(mine[1].type).toBe("sugar");
      expect(mine[mine.length - 1].type).toBe("model");
      const types = mine.map((s) => s.type);
      const firstExercise = types.indexOf("exercise");
      expect(types.indexOf("rules")).toBe(firstExercise + 1);
      expect(types.lastIndexOf("concept")).toBeLessThan(firstExercise);
      expect(types.indexOf("quiz")).toBeGreaterThan(types.indexOf("rules"));
      expect(mine.filter((s) => s.type === "concept").length).toBe(lesson.concepts.length);
      expect(mine.filter((s) => s.type === "quiz").length).toBe(lesson.quiz.length);
      // stepIndex is a clean 0..n-1 timeline position.
      expect(mine.map((s) => s.stepIndex)).toEqual(mine.map((_, i) => i));
    }
  });

  test("quick checks attach to their concept and test it", () => {
    const checks = steps.filter((s) => s.type === "quick-check");
    const expected = LESSONS.reduce((acc, l) => acc + l.concepts.filter((c) => c.check).length, 0);
    expect(checks.length).toBe(expected);
    for (const check of checks) {
      expect(check.refs).toEqual([{ kind: "tests", to: check.conceptId, source: "inferred" }]);
      const conceptStep = steps.find((s) => s.id === check.conceptId);
      expect(check.order).toBe(conceptStep.order + 1);
    }
  });

  test("exercise steps carry solutions and checker as metadata", () => {
    for (const lesson of LESSONS) {
      const exercise = steps.find((s) => s.id === "L" + lesson.id + ":exercise");
      expect(exercise.meta.hasChecker).toBe(true);
      expect(exercise.meta.solutionCount).toBe(lesson.solutions.length);
      expect(exercise.refs.every((r) => r.kind === "practises" && r.source === "explicit")).toBe(true);
      expect(exercise.refs.length).toBeGreaterThan(0);
    }
  });

  test("quiz items resolve their tests tag to a concept reference", () => {
    const quiz = steps.filter((s) => s.type === "quiz");
    expect(quiz.length).toBe(LESSONS.reduce((acc, l) => acc + l.quiz.length, 0));
    expect(quiz.every((s) => s.refs[0].kind === "tests" && s.refs[0].to !== null)).toBe(true);
  });

  test("typed references exist for mystery, sugar and model", () => {
    const mystery = steps.find((s) => s.id === "L1:mystery");
    expect(mystery.refs.some((r) => r.kind === "resolvedBy" && r.to === "L1:9")).toBe(true);
    const sugar = steps.find((s) => s.id === "L1:sugar");
    expect(sugar.refs.every((r) => r.kind === "previews")).toBe(true);
    const model = steps.find((s) => s.id === "L1:model");
    expect(model.refs.length).toBe(LESSONS[0].concepts.length);
    expect(model.refs.every((r) => r.kind === "recalls" && r.source === "inferred")).toBe(true);
  });
});

describe("teachingChecks", () => {
  const graph = migrateGraph(GRAPH, TEACHING_SEED);
  const result = teachingChecks(LESSONS, graph, OPTS);
  const kinds = result.problems.map((p) => p.kind);

  test("mystery payoffs match the lesson-order audit", () => {
    const payoff = Object.fromEntries(result.payoffs.map((p) => [p.lessonId, p.payoff]));
    expect(payoff).toEqual({
      1: 10, 2: 4, 3: 4, 4: 1, 5: 2, 6: 4, 7: null, 8: 7,
      9: 2, 10: 2, 11: 2, 12: 6, 13: 2, 14: 3, 15: 4, 16: 2,
    });
    expect(kinds.filter((k) => k === "mystery-late-payoff").length).toBe(7);
    expect(kinds.filter((k) => k === "mystery-unresolved").length).toBe(1);
  });

  test("known structural warnings surface, coverage is complete", () => {
    // L2 mystery spends setTimeout, taught in lesson 10.
    expect(result.problems.some((p) => p.kind === "mystery-untaught-name" && p.lessonId === 2)).toBe(true);
    // L12 exercise asks for an async rewrite before lesson 13.
    expect(result.problems.filter((p) => p.kind === "exercise-untaught").length).toBe(2);
    // The v1 checks are retained.
    expect(kinds.filter((k) => k === "forward-ref").length).toBe(8);
    expect(kinds).toContain("stale-graph-entry");
    expect(kinds).not.toContain("quiz-tag");
    for (const c of result.coverage) {
      expect(c.mystery && c.sugar && c.exercise && c.checker && c.solutions && c.rules && c.model).toBe(true);
      expect(c.quiz).toBeGreaterThan(0);
    }
  });

  test("reordering concepts updates the payoff", () => {
    // Move L1's resolver (origin L1:9) to Concept 3 in the rearranged view.
    const moved = LESSONS.map((lesson) => ({
      ...lesson,
      concepts: lesson.concepts.map((c, i) => ({ ...c, originId: "L" + lesson.id + ":" + i })),
    }));
    const [resolver] = moved[0].concepts.splice(9, 1);
    moved[0].concepts.splice(2, 0, resolver);
    const payoffs = mysteryPayoffs(moved, graph);
    expect(payoffs[0].payoff).toBe(3);
    expect(payoffs[0].late).toBe(false);
    const rechecked = teachingChecks(moved, graph, OPTS);
    expect(rechecked.problems.some((p) => p.kind === "mystery-late-payoff" && p.lessonId === 1)).toBe(false);
  });

  test("moving the resolver to another lesson breaks the payoff", () => {
    const moved = LESSONS.map((lesson) => ({
      ...lesson,
      concepts: lesson.concepts.map((c, i) => ({ ...c, originId: "L" + lesson.id + ":" + i })),
    }));
    const [resolver] = moved[0].concepts.splice(9, 1);
    moved[1].concepts.push(resolver);
    const rechecked = teachingChecks(moved, graph, OPTS);
    expect(rechecked.payoffs[0].moved).toBe(true);
    expect(rechecked.payoffs[0].movedLater).toBe(true);
    expect(rechecked.payoffs[0].movedEarlier).toBe(false);
    const warning = rechecked.problems.find((p) => p.kind === "mystery-resolution-moved" && p.lessonId === 1);
    expect(warning.reason).toContain("later lesson");
  });

  test("synthetic missing steps and untaught practise are reported", () => {
    const lessons = [
      {
        id: 1,
        title: "One",
        concepts: [{ heading: "a", text: "t", purpose: "p", code: "var x;" }],
        exercise: "Do a.",
        starter: "var x;",
        solutions: [],
        checklist: [],
        realTalk: "",
        quiz: [],
        hasModel: false,
      },
      {
        id: 2,
        title: "Two",
        sugarPreview: { text: "s", code: "var y;" },
        concepts: [{ heading: "b", text: "t", purpose: "p", code: "var y;" }],
        exercise: "Do b.",
        starter: "var y;",
        solutions: [{ title: "s", note: "n", code: "var y;" }],
        checklist: ["remember"],
        realTalk: "talk",
        quiz: [{ q: "?", options: [], answer: 0, why: "w", tests: "b" }],
      },
    ];
    const syntheticGraph = migrateGraph(
      {
        version: 2,
        nodes: {},
        overrides: {},
        edges: [],
        teaching: {
          lessons: {
            "1": {
              mystery: { resolvedBy: ["L1:0"], usesNames: [{ name: "b-name", taughtBy: "L2:0" }], source: "explicit" },
              sugarPreview: { previews: ["L2:0"], source: "explicit" },
              exercise: { practises: ["L2:0"], source: "explicit" },
            },
          },
        },
      },
      null
    );
    const checked = teachingChecks(lessons, syntheticGraph, { mysteries: { 1: { q: "why?" } }, exerciseCheckLessonIds: [2] });
    const found = checked.problems.map((p) => p.kind);
    expect(found).toContain("mystery-missing"); // lesson 2
    expect(found).toContain("sugar-missing"); // lesson 1
    expect(found).toContain("sugar-preview-forward");
    expect(found).toContain("mystery-untaught-name");
    expect(found).toContain("exercise-untaught");
    expect(found).toContain("exercise-checker-missing");
    expect(found).toContain("exercise-solutions-missing");
    expect(found).toContain("rules-missing");
    expect(found).toContain("model-missing");
    expect(found).toContain("exercise-no-practises"); // lesson 2 has no metadata
    expect(found).toContain("quiz-missing"); // lesson 1 quiz: []
    expect(checked.coverage[0].quiz).toBe(0);
  });

  test("empty quiz and empty concepts warn instead of a quiet 0Q/0C", () => {
    const lessons = [
      { id: 1, title: "Empty", concepts: [], quiz: [], checklist: [], solutions: [] },
      {
        id: 2, title: "Full", sugarPreview: { text: "s", code: "var y;" },
        concepts: [{ heading: "b", text: "t", purpose: "p", code: "var y;" }],
        exercise: "Do b.", starter: "var y;", solutions: [{ title: "s", note: "n", code: "var y;" }],
        checklist: ["remember"], quiz: [{ q: "?", options: [], answer: 0, why: "w", tests: "b" }],
      },
    ];
    const checked = teachingChecks(lessons, migrateGraph({ version: 2, nodes: {}, overrides: {}, edges: [], teaching: { lessons: {} } }, null), { mysteries: {}, exerciseCheckLessonIds: [2] });
    expect(checked.problems.some((p) => p.kind === "quiz-missing" && p.lessonId === 1)).toBe(true);
    expect(checked.problems.some((p) => p.kind === "concepts-missing" && p.lessonId === 1)).toBe(true);
    expect(checked.problems.some((p) => (p.kind === "quiz-missing" || p.kind === "concepts-missing") && p.lessonId === 2)).toBe(false);
    expect(checked.coverage[0]).toMatchObject({ concepts: 0, quiz: 0 });
  });

  test("resolver moved to an earlier lesson is resolved-before-mystery, not moved-out", () => {
    const moved = LESSONS.map((lesson) => ({
      ...lesson,
      concepts: lesson.concepts.map((c, i) => ({ ...c, originId: "L" + lesson.id + ":" + i })),
    }));
    const [resolver] = moved[1].concepts.splice(3, 1); // L2 mystery resolver L2:3
    moved[0].concepts.push(resolver);
    const rechecked = teachingChecks(moved, graph, OPTS);
    expect(rechecked.payoffs[1].moved).toBe(true);
    expect(rechecked.payoffs[1].movedEarlier).toBe(true);
    expect(rechecked.payoffs[1].movedLater).toBe(false);
    expect(rechecked.payoffs[1].payoff).toBeNull();
    const warning = rechecked.problems.find((p) => p.kind === "mystery-resolution-moved" && p.lessonId === 2);
    expect(warning.reason).toContain("resolved before the mystery is posed");
  });

  test("unknown resolver id is broken, distinct from moved", () => {
    const syntheticGraph = migrateGraph(
      { version: 2, nodes: {}, overrides: {}, edges: [], teaching: { lessons: { "1": { mystery: { resolvedBy: ["L9:9"], usesNames: [], source: "explicit" } } } } },
      null
    );
    const lessons = [{ id: 1, title: "One", concepts: [{ heading: "a", text: "t", purpose: "p", code: "var x;" }], quiz: [{ q: "?", options: [], answer: 0, why: "w", tests: "a" }], checklist: ["r"], solutions: [] }];
    const checked = teachingChecks(lessons, syntheticGraph, { mysteries: { 1: { q: "why?" } }, exerciseCheckLessonIds: [] });
    expect(checked.payoffs[0].broken).toBe(true);
    expect(checked.payoffs[0].movedEarlier).toBe(false);
    expect(checked.payoffs[0].movedLater).toBe(false);
    const warning = checked.problems.find((p) => p.kind === "mystery-resolution-moved");
    expect(warning.reason).toContain("matches no current concept");
  });

  test("sugar previewing an earlier-lesson concept is stale", () => {
    const lessons = [1, 2].map((id) => ({
      id, title: "L" + id, sugarPreview: { text: "s", code: "var y;" },
      concepts: [{ heading: "h" + id, text: "t", purpose: "p", code: "var y;" }],
      exercise: "Do.", starter: "var y;", solutions: [{ title: "s", note: "n", code: "var y;" }],
      checklist: ["r"], quiz: [{ q: "?", options: [], answer: 0, why: "w", tests: "h" + id }],
    }));
    const syntheticGraph = migrateGraph(
      { version: 2, nodes: {}, overrides: {}, edges: [], teaching: { lessons: { "2": { sugarPreview: { previews: ["L1:0"], source: "explicit" } } } } },
      null
    );
    const checked = teachingChecks(lessons, syntheticGraph, { mysteries: { 1: { q: "?" }, 2: { q: "?" } }, exerciseCheckLessonIds: [1, 2] });
    const stale = checked.problems.find((p) => p.kind === "sugar-preview-stale");
    expect(stale.lessonId).toBe(2);
    expect(stale.reason).toContain("earlier lesson");
    expect(checked.problems.some((p) => p.kind === "sugar-preview-forward")).toBe(false);
  });
});

describe("studio CLI", () => {
  const root = join(import.meta.dir, "..");

  test("validate reports the teaching structure and exits clean", () => {
    const out = execFileSync("node", ["scripts/studio.mjs", "validate"], { cwd: root, encoding: "utf8" });
    expect(out).toContain("mystery payoff:");
    expect(out).toContain("L1 C10");
    expect(out).toContain("L7 unresolved");
    expect(out).toContain("teaching steps");
    expect(out).toContain("full step coverage in 16/16 lessons");
  });

  test("merge dry-run accepts a v1 export and plans a v2 graph", () => {
    const dir = mkdtempSync(join(tmpdir(), "studio-merge-"));
    const v1Graph = { ...GRAPH, version: 1 };
    delete v1Graph.teaching;
    delete v1Graph.migratedFrom;
    const exportFile = {
      version: 1,
      baseline: {
        lessons: LESSONS.map((l) => ({
          id: l.id,
          concepts: l.concepts.map((c) => ({
            heading: c.heading,
            text: c.text,
            purpose: c.purpose,
            code: c.code,
            check: c.check ?? null,
            diagram: c.diagram ?? null,
          })),
        })),
      },
      edited: {
        lessons: LESSONS.map((l) => ({
          id: l.id,
          concepts: l.concepts.map((c, i) => ({
            origin: { lesson: l.id, index: i },
            heading: c.heading,
            text: c.text,
            purpose: c.purpose,
            code: c.code,
          })),
        })),
      },
      graph: v1Graph,
    };
    const path = join(dir, "export.json");
    writeFileSync(path, JSON.stringify(exportFile));
    const out = execFileSync("node", ["scripts/studio.mjs", "merge", path, "--dry-run"], {
      cwd: root,
      encoding: "utf8",
    });
    expect(out).toContain("merge plan verified (dry run");
    expect(out).toContain("graph v2:");
    expect(out).toContain("teaching steps");
    expect(out).toContain("dropped stale graph entries: L13:4");
  });
});
