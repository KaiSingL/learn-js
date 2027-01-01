import { describe, expect, test } from "bun:test";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  blockingProblems,
  flattenTeaching,
  migrateGraph,
  mysteryPayoffs,
  remapGraph,
  seedForName,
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

  test("the shipped graph is v2, with intentionally corrected and recorded edges", () => {
    expect(GRAPH.version).toBe(2);
    // Not "v1 counts intact": migration preserves a graph verbatim, but
    // the shipped graph intentionally corrected the Symbol edge and
    // recorded extra equality uses, so its edge count grew past v1's.
    expect(counts(GRAPH)).toEqual({ nodes: 88, edges: 17, newNames: 122, overrides: 17 });
    expect(Object.keys(GRAPH.teaching.lessons).length).toBe(16);
    // Stale entry preserved by migration, surfaced by checks, not deleted.
    expect(GRAPH.nodes["L13:4"]).toBeDefined();
    // Corrected edge: Symbol is taught at L14:5 (Symbol.iterator), not
    // L13:3 (async rejection) as the v1 graph had it.
    const symbolEdge = GRAPH.edges.find((e) => e.from === "L7:2" && e.names.includes("Symbol"));
    expect(symbolEdge.to).toBe("L14:5");
    expect(LESSONS[13].concepts[5].heading).toContain("protocols");
    // Recorded equality uses before the L7:1 full teaching, including
    // !== spent at L1:6, one concept before its L1:7 seed.
    const equalityUses = GRAPH.edges
      .filter((e) => e.to === "L7:1")
      .map((e) => e.from + " " + e.names.join(","))
      .sort();
    expect(equalityUses).toEqual([
      "L1:1 ===", "L1:10 ===", "L1:2 ===", "L1:3 ===", "L1:6 !==", "L1:6 ===",
      "L1:7 !==", "L1:7 ===", "L1:9 ===", "L2:1 ===", "L3:6 ===", "L4:0 ===",
    ]);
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
    expect(counts(graph).edges).toBe(17);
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
    // The v1 checks are retained. Recorded seeded equality uses no
    // longer read as forward refs: recorded uses on their seed are info,
    // and recorded uses before the seed (=== at L1:1 to L1:3, !== at
    // L1:6) warn as use-before-seed instead. All of it is curriculum
    // warning, none of it blocks: the shipped graph has no errors.
    expect(kinds.filter((k) => k === "forward-ref").length).toBe(5);
    expect(kinds.filter((k) => k === "use-before-seed").length).toBe(4);
    expect(kinds.filter((k) => k === "seed-content-gap").length).toBe(2);
    expect(blockingProblems(result)).toEqual([]);
    expect(result.problems.every((p) => p.severity === "warn")).toBe(true);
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

describe("seeded names: seed vs full teaching", () => {
  const graph = migrateGraph(GRAPH, TEACHING_SEED);
  const result = teachingChecks(LESSONS, graph, OPTS);

  test("the shipped graph seeds === and !== early, == named-only, all landing at L7:1", () => {
    expect(GRAPH.teaching.nameSeeds).toEqual(TEACHING_SEED.nameSeeds);
    const byName = Object.fromEntries(GRAPH.teaching.nameSeeds.map((s) => [s.name, s]));
    expect(byName["==="].seededAt).toBe("L1:6"); // undefined/null concept
    expect(byName["==="].seedKind).toBe("seed");
    expect(byName["==="].meaning).toContain("No conversion");
    expect(byName["==="].meaning).toContain("same primitive value");
    expect(byName["==="].meaning).toContain("same object reference");
    // The NaN exception is part of the seed meaning, not a later surprise.
    expect(byName["==="].meaning).toContain("except NaN, which is not equal to itself");
    expect(byName["==="].fullTeaching).toBe("L7:1");
    expect(byName["==="].contentGap).toContain("L1:1");
    expect(byName["!=="].seededAt).toBe("L1:7");
    expect(byName["!=="].fullTeaching).toBe("L7:1");
    // !== is spent at L1:6, before its seed: recorded honestly as a gap.
    expect(byName["!=="].contentGap).toContain("L1:6");
    expect(byName["=="].seededAt).toBe("L7:mystery");
    expect(byName["=="].seedKind).toBe("named-only");
    expect(byName["=="].meaning).toContain("conversion-first");
    expect(byName["=="].fullTeaching).toBe("L7:1");
    expect(LESSONS[6].concepts[1].heading).toBe("== coerces, === does not");
  });

  test("recorded uses on the seed are info, recorded uses before it warn, neither is a forward ref", () => {
    const forward = result.problems.filter((p) => p.kind === "forward-ref");
    expect(forward.some((p) => p.reason.includes("===") || p.reason.includes("!=="))).toBe(false);
    const beforeSeed = result.problems.filter((p) => p.kind === "use-before-seed");
    expect(beforeSeed.map((p) => p.nodeId + " " + p.name)).toEqual(["L1:1 ===", "L1:2 ===", "L1:3 ===", "L1:6 !=="]);
    expect(beforeSeed.every((p) => p.severity === "warn" && p.reason.includes("recorded use"))).toBe(true);
    const seedUses = result.infos.filter((p) => p.kind === "seed-use");
    expect(seedUses.map((p) => p.nodeId + " " + p.name).sort()).toEqual([
      "L1:10 ===", "L1:6 ===", "L1:7 !==", "L1:7 ===", "L1:9 ===",
      "L2:1 ===", "L3:6 ===", "L4:0 ===", "L7:mystery ==",
    ]);
    expect(seedUses.every((p) => p.severity === "info" && p.reason.includes("recorded use"))).toBe(true);
    // Info never inflates the warning list.
    expect(result.problems.some((p) => p.kind === "seed-use")).toBe(false);
    // Counts are recorded uses only (edges / usesNames), labelled as
    // such in the model summary; unrecorded exercise/rules/quiz/sugar
    // uses of === and !== exist in the content and are not counted.
    const summary = Object.fromEntries(result.nameSeeds.map((s) => [s.name, s]));
    expect(summary["==="]).toMatchObject({ status: "content-gap", recordedSeedUses: 7, recordedBeforeSeedUses: 3 });
    expect(summary["==="].seededAtLabel).toContain("L1 C7");
    expect(summary["==="].fullTeachingLabel).toContain("L7 C2");
    expect(summary["!=="]).toMatchObject({ status: "content-gap", recordedSeedUses: 1, recordedBeforeSeedUses: 1 });
    expect(summary["=="]).toMatchObject({ status: "ok", seedKind: "named-only", recordedSeedUses: 1, recordedBeforeSeedUses: 0 });
    expect(summary["=="].seededAtLabel).toContain("L7 mystery");
    expect(summary["==="].seedUses).toBeUndefined();
  });

  test("seed and full teaching land on their timeline steps", () => {
    const steps = flattenTeaching(LESSONS, { ...OPTS, graph });
    const seedStep = steps.find((s) => s.id === "L1:6");
    expect(seedStep.meta.seeds.map((s) => s.name)).toEqual(["==="]);
    const fullStep = steps.find((s) => s.id === "L7:1");
    expect(new Set(fullStep.meta.fullTeaching.map((s) => s.name))).toEqual(new Set(["===", "!==", "=="]));
    const mysteryStep = steps.find((s) => s.id === "L7:mystery");
    expect(mysteryStep.meta.seeds).toEqual([
      expect.objectContaining({ name: "==", seedKind: "named-only", fullTeaching: "L7:1" }),
    ]);
  });

  test("seedForName matches qualifiers but never === against the == seed", () => {
    const seeds = TEACHING_SEED.nameSeeds;
    expect(seedForName(seeds, "== coercion").name).toBe("==");
    expect(seedForName(seeds, "===").name).toBe("===");
    expect(seedForName([{ name: "==" }], "===")).toBeNull();
    expect(seedForName(seeds, "prototype")).toBeNull();
  });

  function syntheticLessons() {
    return [1, 2, 3].map((id) => ({
      id,
      title: "L" + id,
      sugarPreview: { text: "s", code: "var y;" },
      concepts: [0, 1].map((i) => ({ heading: "h" + id + i, text: "t", purpose: "p", code: "var y;" })),
      exercise: "Do.",
      starter: "var y;",
      solutions: [{ title: "s", note: "n", code: "var y;" }],
      checklist: ["r"],
      quiz: [{ q: "?", options: [], answer: 0, why: "w", tests: "h" + id + "0" }],
    }));
  }
  function syntheticGraph(nameSeeds, edges, teachingLessons) {
    return migrateGraph(
      { version: 2, nodes: {}, overrides: {}, edges: edges || [], teaching: { lessons: teachingLessons || {}, nameSeeds } },
      null
    );
  }
  const syntheticOpts = {
    mysteries: { 1: { q: "?" }, 2: { q: "?" }, 3: { q: "?" } },
    exerciseCheckLessonIds: [1, 2, 3],
  };
  const widgetSeed = {
    name: "widget",
    seededAt: "L1:1",
    seedKind: "seed",
    meaning: "A widget holds one value.",
    fullTeaching: "L3:0",
    source: "explicit",
  };

  test("a future seeded name classifies before-seed, on-seed and after-full uses", () => {
    const checked = teachingChecks(
      syntheticLessons(),
      syntheticGraph(
        [widgetSeed],
        [
          { from: "L1:0", to: "L3:0", names: ["widget"] }, // before the L1:1 seed
          { from: "L2:0", to: "L3:0", names: ["widget"] }, // on the seed
          { from: "L3:1", to: "L3:0", names: ["widget"] }, // after full teaching: ordinary
        ]
      ),
      syntheticOpts
    );
    expect(checked.problems.filter((p) => p.kind === "use-before-seed").map((p) => p.nodeId)).toEqual(["L1:0"]);
    expect(checked.problems.some((p) => p.kind === "forward-ref")).toBe(false);
    expect(checked.infos.filter((p) => p.kind === "seed-use").map((p) => p.nodeId)).toEqual(["L2:0"]);
    expect(checked.nameSeeds[0]).toMatchObject({ status: "ok", recordedSeedUses: 1, recordedBeforeSeedUses: 1 });
  });

  test("missing, broken and moved full teaching report distinctly, broken records are errors", () => {
    const cases = [
      [{ ...widgetSeed, fullTeaching: null }, "seed-full-missing", "error"],
      [{ ...widgetSeed, fullTeaching: "L9:9" }, "seed-full-broken", "error"],
      [{ ...widgetSeed, seededAt: "L9:9" }, "seed-broken", "error"],
      [{ ...widgetSeed, seededAt: null }, "seed-broken", "error"],
      // Full teaching moved to before the seed: the seed is stale, but
      // that is curriculum order a rearrangement created, so it warns
      // and does not block validate/merge.
      [{ ...widgetSeed, seededAt: "L3:1", fullTeaching: "L1:0" }, "seed-full-moved", "warn"],
      [{ ...widgetSeed, meaning: "" }, "seed-meaning-missing", "error"],
    ];
    for (const [seed, kind, severity] of cases) {
      const checked = teachingChecks(syntheticLessons(), syntheticGraph([seed]), syntheticOpts);
      const problem = checked.problems.find((p) => p.kind === kind);
      expect(problem).toBeDefined();
      expect(problem.severity).toBe(severity);
      expect(blockingProblems(checked).some((p) => p.kind === kind)).toBe(severity === "error");
      expect(checked.nameSeeds[0].status).toBe("broken");
    }
    const duplicate = teachingChecks(syntheticLessons(), syntheticGraph([widgetSeed, widgetSeed]), syntheticOpts);
    expect(duplicate.problems.find((p) => p.kind === "seed-duplicate").severity).toBe("error");
  });

  test("broken edges and teaching references are errors, curriculum order only warns", () => {
    const brokenEdge = teachingChecks(
      syntheticLessons(),
      syntheticGraph([], [
        { from: "L1:0", to: "L9:9", names: ["widget"] },
        { from: "L9:9", to: "L1:0", names: ["gadget"] },
      ]),
      syntheticOpts
    );
    expect(brokenEdge.problems.filter((p) => p.kind === "broken-edge").length).toBe(2);
    expect(brokenEdge.problems.filter((p) => p.kind === "broken-edge").every((p) => p.severity === "error")).toBe(true);
    expect(blockingProblems(brokenEdge).length).toBe(2);

    const brokenRefs = teachingChecks(
      syntheticLessons(),
      syntheticGraph([], [], {
        "1": {
          mystery: { resolvedBy: ["L9:9"], usesNames: [{ name: "widget", taughtBy: "L9:8" }], source: "explicit" },
          sugarPreview: { previews: ["L9:7"], source: "explicit" },
          exercise: { practises: ["L9:6"], source: "explicit" },
        },
      }),
      syntheticOpts
    );
    for (const kind of ["mystery-resolution-moved", "mystery-untaught-name", "sugar-preview-broken", "exercise-practises-broken"]) {
      expect(brokenRefs.problems.find((p) => p.kind === kind).severity).toBe("error");
    }

    // Forward refs, recorded use before a seed and content gaps are
    // honest curriculum state: warnings, never blocking.
    const curriculum = teachingChecks(
      syntheticLessons(),
      syntheticGraph(
        [{ ...widgetSeed, contentGap: "widget is spent before its seed." }],
        [
          { from: "L1:0", to: "L3:0", names: ["widget"] },
          { from: "L1:0", to: "L3:0", names: ["gadget"] },
        ]
      ),
      syntheticOpts
    );
    expect(curriculum.problems.map((p) => p.kind)).toContain("use-before-seed");
    expect(curriculum.problems.map((p) => p.kind)).toContain("seed-content-gap");
    expect(curriculum.problems.map((p) => p.kind)).toContain("forward-ref");
    expect(blockingProblems(curriculum)).toEqual([]);
  });

  test("a content gap warns without blocking seed classification", () => {
    const checked = teachingChecks(
      syntheticLessons(),
      syntheticGraph(
        [{ ...widgetSeed, contentGap: "widget is used in the L1 mystery before this seed." }],
        [{ from: "L2:0", to: "L3:0", names: ["widget"] }]
      ),
      syntheticOpts
    );
    expect(checked.problems.find((p) => p.kind === "seed-content-gap").severity).toBe("warn");
    expect(checked.infos.some((p) => p.kind === "seed-use")).toBe(true);
    expect(checked.nameSeeds[0].status).toBe("content-gap");
  });

  test("mystery use of a seeded name reads against the seed, not the payoff", () => {
    const checked = teachingChecks(
      syntheticLessons(),
      syntheticGraph([widgetSeed], [], {
        "1": { mystery: { resolvedBy: ["L1:0"], usesNames: [{ name: "widget", taughtBy: "L3:0" }], source: "explicit" } },
      }),
      syntheticOpts
    );
    // The L1 mystery sits before the L1:1 seed.
    expect(checked.problems.some((p) => p.kind === "use-before-seed" && p.nodeId === "L1:mystery")).toBe(true);
    expect(checked.problems.some((p) => p.kind === "mystery-untaught-name")).toBe(false);
  });

  test("an edge disagreeing with the seed full teaching is an error", () => {
    const mismatch = teachingChecks(
      syntheticLessons(),
      syntheticGraph([widgetSeed], [{ from: "L2:0", to: "L2:1", names: ["widget"] }]),
      syntheticOpts
    );
    expect(mismatch.problems.find((p) => p.kind === "seed-full-mismatch").severity).toBe("error");
    const orphan = teachingChecks(
      syntheticLessons(),
      syntheticGraph([widgetSeed], [{ from: "L2:0", to: null, names: ["widget"] }]),
      syntheticOpts
    );
    expect(orphan.problems.find((p) => p.kind === "seed-full-mismatch").severity).toBe("error");
    expect(orphan.problems.some((p) => p.kind === "orphan-name")).toBe(false);
  });

  test("migration backfills nameSeeds, respects an explicit empty list", () => {
    const v1 = { version: 1, nodes: {}, overrides: {}, edges: [], layout: {} };
    expect(migrateGraph(v1, TEACHING_SEED).teaching.nameSeeds).toEqual(TEACHING_SEED.nameSeeds);
    const earlyV2 = migrateGraph(GRAPH, TEACHING_SEED);
    delete earlyV2.teaching.nameSeeds;
    expect(migrateGraph(earlyV2, TEACHING_SEED).teaching.nameSeeds).toEqual(TEACHING_SEED.nameSeeds);
    const optedOut = migrateGraph(GRAPH, TEACHING_SEED);
    optedOut.teaching.nameSeeds = [];
    expect(migrateGraph(optedOut, TEACHING_SEED).teaching.nameSeeds).toEqual([]);
  });

  test("remapGraph rewrites seed ids, keeps step seeds, drops to null", () => {
    const remap = new Map();
    LESSONS.forEach((lesson) => {
      lesson.concepts.forEach((_, i) => remap.set("L" + lesson.id + ":" + i, "L" + lesson.id + ":" + i));
    });
    remap.set("L1:6", "L1:0"); // seed concept moves
    remap.set("L7:1", "L7:0"); // full teaching moves
    const { graph: remapped } = remapGraph(graph, remap);
    const byName = Object.fromEntries(remapped.teaching.nameSeeds.map((s) => [s.name, s]));
    expect(byName["==="].seededAt).toBe("L1:0");
    expect(byName["==="].fullTeaching).toBe("L7:0");
    expect(byName["=="].seededAt).toBe("L7:mystery"); // step id, lesson-scoped
    expect(byName["=="].fullTeaching).toBe("L7:0");
    expect(byName["==="].meaning).toContain("No conversion");

    remap.delete("L7:1");
    const droppedResult = remapGraph(graph, remap);
    const droppedByName = Object.fromEntries(droppedResult.graph.teaching.nameSeeds.map((s) => [s.name, s]));
    expect(droppedByName["==="].fullTeaching).toBeNull();
    expect(droppedResult.dropped).toContain("L7:1");
    // The broken full teaching then surfaces in checks instead of vanishing.
    const checked = teachingChecks(LESSONS, droppedResult.graph, OPTS);
    expect(checked.problems.some((p) => p.kind === "seed-full-missing" && p.name === "===")).toBe(true);
  });
});

describe("studio CLI", () => {
  const root = join(import.meta.dir, "..");

  function runCli(args) {
    const result = spawnSync("node", ["scripts/studio.mjs", ...args], { cwd: root, encoding: "utf8" });
    return { status: result.status, out: (result.stdout || "") + (result.stderr || "") };
  }
  function writeTempJson(name, value) {
    const dir = mkdtempSync(join(tmpdir(), "studio-cli-"));
    const path = join(dir, name);
    writeFileSync(path, JSON.stringify(value));
    return path;
  }
  function writeMergeExport(graph, version) {
    return writeTempJson("export.json", {
      version: version || 2,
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
      graph,
    });
  }
  function cloneGraph() {
    return JSON.parse(JSON.stringify(GRAPH));
  }

  test("validate reports the teaching structure and exits clean despite curriculum warnings", () => {
    const { status, out } = runCli(["validate"]);
    expect(status).toBe(0);
    expect(out).toContain("mystery payoff:");
    expect(out).toContain("L1 C10");
    expect(out).toContain("L7 unresolved");
    expect(out).toContain("teaching steps");
    expect(out).toContain("full step coverage in 16/16 lessons");
    // Seed vs full teaching is printed, recorded seed use is info,
    // recorded early use and content gaps warn without failing validate.
    expect(out).toContain("seeded name: === seed at L1 C7");
    expect(out).toContain("full teaching L7 C2");
    expect(out).toContain("seeded name: !== seed at L1 C8");
    expect(out).toContain("seeded name: == named-only at L7 mystery");
    expect(out).toContain("ℹ seed-use:");
    expect(out).toContain("⚠ use-before-seed:");
    expect(out).toContain("⚠ seed-content-gap:");
    expect(out).toContain("17 recorded uses edges");
    expect(out).toContain("0 error(s)");
    expect(out).toContain("curriculum warning(s)");
    expect(out).toContain("9 recorded allowed seed use(s)");
    expect(out).toContain("7 recorded allowed seed use(s) · 3 recorded use(s) before seed");
    expect(out).toContain("1 recorded allowed seed use(s) · 1 recorded use(s) before seed");
  });

  test("validate exits nonzero on a synthetic broken seed or broken edge", () => {
    const brokenSeed = cloneGraph();
    brokenSeed.teaching.nameSeeds[0].seededAt = "L99:0";
    const seedResult = runCli(["validate", writeTempJson("broken-seed.json", brokenSeed)]);
    expect(seedResult.status).not.toBe(0);
    expect(seedResult.out).toContain("✗ seed-broken:");
    expect(seedResult.out).toContain("error(s)");

    const brokenEdge = cloneGraph();
    brokenEdge.edges.push({ from: "L1:0", to: "L99:0", names: ["widget"], kind: "uses", source: "explicit" });
    const edgeResult = runCli(["validate", writeTempJson("broken-edge.json", brokenEdge)]);
    expect(edgeResult.status).not.toBe(0);
    expect(edgeResult.out).toContain("✗ broken-edge:");
  });

  test("validate exits clean when the only problems are curriculum warnings", () => {
    const curriculumOnly = cloneGraph();
    // A recorded forward reference on top of the shipped content gaps
    // and recorded use-before-seed warnings: all warn, none block.
    curriculumOnly.edges.push({ from: "L1:0", to: "L7:1", names: ["widget"], kind: "uses", source: "explicit" });
    const { status, out } = runCli(["validate", writeTempJson("curriculum.json", curriculumOnly)]);
    expect(status).toBe(0);
    expect(out).toContain("⚠ forward-ref:");
    expect(out).toContain("⚠ use-before-seed:");
    expect(out).toContain("0 error(s)");
  });

  test("merge dry-run accepts a v1 export and plans a v2 graph", () => {
    const v1Graph = { ...GRAPH, version: 1 };
    delete v1Graph.teaching;
    delete v1Graph.migratedFrom;
    const out = execFileSync("node", ["scripts/studio.mjs", "merge", writeMergeExport(v1Graph, 1), "--dry-run"], {
      cwd: root,
      encoding: "utf8",
    });
    expect(out).toContain("merge plan verified (dry run");
    expect(out).toContain("graph v2:");
    expect(out).toContain("17 recorded uses edges");
    expect(out).toContain("teaching steps");
    expect(out).toContain("dropped stale graph entries: L13:4");
    // A v1 export gains the seeded names through migration and remap.
    // Curriculum warnings (recorded use before seed, content gaps) are
    // reported in the plan and do not refuse the merge.
    expect(out).toContain("seeded name: === seed at L1 C7");
    expect(out).toContain("4 recorded use-before-seed");
    expect(out).toContain("9 recorded allowed seed use(s)");
    expect(out).toContain("0 error(s)");
    expect(out).toContain("curriculum warning(s)");
  });

  test("merge refuses a synthetic broken seed or broken edge, even as a dry run", () => {
    const brokenSeed = cloneGraph();
    brokenSeed.teaching.nameSeeds[1].fullTeaching = "L99:0";
    const seedResult = runCli(["merge", writeMergeExport(brokenSeed), "--dry-run"]);
    expect(seedResult.status).not.toBe(0);
    expect(seedResult.out).toContain("MERGE ABORTED");
    expect(seedResult.out).toContain("seed-full-broken");
    expect(seedResult.out).not.toContain("merge plan verified");

    const brokenEdge = cloneGraph();
    brokenEdge.edges.push({ from: "L99:0", to: "L1:0", names: ["widget"], kind: "uses", source: "explicit" });
    const edgeResult = runCli(["merge", writeMergeExport(brokenEdge), "--dry-run"]);
    expect(edgeResult.status).not.toBe(0);
    expect(edgeResult.out).toContain("MERGE ABORTED");
    expect(edgeResult.out).toContain("broken-edge");
    expect(edgeResult.out).not.toContain("merge plan verified");
  });
});
