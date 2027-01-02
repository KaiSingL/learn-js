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
    // Batch C splits added node entries for new split parts and dropped
    // one stale try/catch entry that sat on the L15 import/export concept.
    // Batch B added ten backed gloss records (parameter/argument, method,
    // Dog.prototype, try/catch, error.name, ||, Array.prototype, settled,
    // resolve/reject mapping, ISO string) with no new nodes or edges.
    // Batch C added nine backed gloss records (falsy/truthiness, &&,
    // single-threaded, frame, task queue, macrotask, factory, well-known
    // key, own enumerable object spread) and renamed the Error and splice
    // records to match the glosses their concept text now gives.
    expect(counts(GRAPH)).toEqual({ nodes: 101, edges: 14, newNames: 172, overrides: 16 });
    expect(Object.keys(GRAPH.teaching.lessons).length).toBe(16);
    // The stale L13:4 entry was dropped by the warning-fix remap.
    expect(GRAPH.nodes["L13:4"]).toBeUndefined();
    // Corrected edge: Symbol is taught at L14:8 (Symbol.iterator, after
    // the Batch C factory/yield splits), not
    // L13:3 (async rejection) as the v1 graph had it.
    const symbolEdge = GRAPH.edges.find((e) => e.from === "L7:5" && e.names.includes("Symbol"));
    expect(symbolEdge.to).toBe("L14:8");
    expect(LESSONS[13].concepts[8].heading).toContain("protocols");
    // Recorded equality uses before the L7:0 full teaching, all after
    // the L1:1 seed.
    const equalityUses = GRAPH.edges
      .filter((e) => e.to === "L7:0")
      .map((e) => e.from + " " + e.names.join(","))
      .sort();
    expect(equalityUses).toEqual([
      "L1:10 ===", "L1:2 ===", "L1:3 ===", "L1:5 ===", "L1:6 !==", "L1:6 ===",
      "L1:7 !==", "L1:7 ===", "L1:9 ===", "L2:0 ===", "L3:7 ===", "L4:0 ===",
    ]);
  });

  test("remapGraph rewrites teaching references and reports drops", () => {
    const migrated = migrateGraph(GRAPH, TEACHING_SEED);
    const remap = new Map();
    LESSONS.forEach((lesson) => {
      lesson.concepts.forEach((_, i) => remap.set("L" + lesson.id + ":" + i, "L" + lesson.id + ":" + i));
    });
    remap.set("L1:2", "L1:5"); // pretend the resolver moved to Concept 6
    const { graph, dropped } = remapGraph(migrated, remap);
    expect(graph.teaching.lessons["1"].mystery.resolvedBy).toEqual(["L1:5"]);
    expect(graph.teaching.lessons["1"].mystery.usesNames[0].taughtBy).toBe("L1:5");
    expect(graph.teaching.lessons["1"].exercise.practises).toEqual(["L1:6", "L1:7"]);
    expect(dropped).not.toContain("L13:4");
    expect(graph.nodes["L13:4"]).toBeUndefined();
    expect(counts(graph).edges).toBe(14);
  });
});

describe("flattenTeaching: learner order", () => {
  const graph = migrateGraph(GRAPH, TEACHING_SEED);
  const steps = flattenTeaching(LESSONS, { ...OPTS, graph });

  test("every lesson runs Mystery, Sugar, Concepts, Exercise, Rules, Quiz, My note", () => {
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

  test("typed references exist for mystery, sugar and My note", () => {
    const mystery = steps.find((s) => s.id === "L1:mystery");
    expect(mystery.refs.some((r) => r.kind === "resolvedBy" && r.to === "L1:2")).toBe(true);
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

  test("every mystery payoff lands by Concept 3", () => {
    const payoff = Object.fromEntries(result.payoffs.map((p) => [p.lessonId, p.payoff]));
    expect(payoff).toEqual({
      1: 3, 2: 3, 3: 2, 4: 1, 5: 2, 6: 3, 7: 3, 8: 3,
      9: 2, 10: 2, 11: 2, 12: 3, 13: 2, 14: 3, 15: 3, 16: 2,
    });
    expect(kinds.filter((k) => k === "mystery-late-payoff").length).toBe(0);
    expect(kinds.filter((k) => k === "mystery-unresolved").length).toBe(0);
  });

  test("shipped curriculum has complete coverage and no code-name warnings", () => {
    // The code-name audit scans lesson code itself. Every catalogued
    // built-in first spend now has a genuine seed, a teaching record at
    // or before the spend, a recorded sugar/mystery preview, or was
    // replaced with already-taught primitives.
    expect(result.problems).toEqual([]);
    expect(result.codeNames.scannedFields).toBe(224);
    expect(result.codeNames.warnings).toBe(0);
    expect(blockingProblems(result)).toEqual([]);
    for (const c of result.coverage) {
      expect(c.mystery && c.sugar && c.exercise && c.checker && c.solutions && c.rules && c.model).toBe(true);
      expect(c.quiz).toBeGreaterThan(0);
    }
  });

  test("reordering concepts updates the payoff", () => {
    // Move L1's resolver (origin L1:2) to Concept 6 in the rearranged view.
    const moved = LESSONS.map((lesson) => ({
      ...lesson,
      concepts: lesson.concepts.map((c, i) => ({ ...c, originId: "L" + lesson.id + ":" + i })),
    }));
    const [resolver] = moved[0].concepts.splice(2, 1);
    moved[0].concepts.splice(5, 0, resolver);
    const payoffs = mysteryPayoffs(moved, graph);
    expect(payoffs[0].payoff).toBe(6);
    expect(payoffs[0].late).toBe(true);
    const rechecked = teachingChecks(moved, graph, OPTS);
    expect(rechecked.problems.some((p) => p.kind === "mystery-late-payoff" && p.lessonId === 1)).toBe(true);
  });

  test("moving the resolver to another lesson breaks the payoff", () => {
    const moved = LESSONS.map((lesson) => ({
      ...lesson,
      concepts: lesson.concepts.map((c, i) => ({ ...c, originId: "L" + lesson.id + ":" + i })),
    }));
    const [resolver] = moved[0].concepts.splice(2, 1);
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
    const [resolver] = moved[1].concepts.splice(2, 1); // L2 mystery resolver L2:2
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

  test("the shipped graph seeds === and !== early, == named-only, all landing at L7:0", () => {
    expect(GRAPH.teaching.nameSeeds).toEqual(TEACHING_SEED.nameSeeds);
    const byName = Object.fromEntries(GRAPH.teaching.nameSeeds.map((s) => [s.name, s]));
    expect(byName["==="].seededAt).toBe("L1:1");
    expect(byName["==="].seedKind).toBe("seed");
    expect(byName["==="].meaning).toContain("No conversion");
    expect(byName["==="].meaning).toContain("except NaN, which is not equal to itself");
    expect(byName["==="].fullTeaching).toBe("L7:0");
    expect(byName["==="].contentGap).toBeUndefined();
    expect(byName["!=="].seededAt).toBe("L1:1");
    expect(byName["!=="].fullTeaching).toBe("L7:0");
    expect(byName["!=="].contentGap).toBeUndefined();
    expect(byName["=="].seededAt).toBe("L7:mystery");
    expect(byName["=="].seedKind).toBe("named-only");
    expect(byName["=="].fullTeaching).toBe("L7:0");
    expect(byName["strict mode (code comment)"].seededAt).toBe("L1:9");
    expect(byName["Symbol"].seededAt).toBe("L7:5");
    expect(LESSONS[6].concepts[0].heading).toBe("== coerces, === does not");
  });

  test("recorded uses on the seed are info and none warn before it", () => {
    expect(result.problems.filter((p) => p.kind === "use-before-seed" || p.kind.indexOf("seed-") === 0)).toEqual([]);
    const seedUses = result.infos.filter((p) => p.kind === "seed-use");
    expect(seedUses.length).toBe(16);
    expect(seedUses.every((p) => p.severity === "info" && p.reason.includes("recorded use"))).toBe(true);
    const summary = Object.fromEntries(result.nameSeeds.map((s) => [s.name, s]));
    expect(summary["==="]).toMatchObject({ status: "ok", recordedSeedUses: 10, recordedBeforeSeedUses: 0 });
    expect(summary["==="].seededAtLabel).toContain("L1 C2");
    expect(summary["==="].fullTeachingLabel).toContain("L7 C1");
    expect(summary["!=="]).toMatchObject({ status: "ok", recordedSeedUses: 2, recordedBeforeSeedUses: 0 });
    expect(summary["=="]).toMatchObject({ status: "ok", seedKind: "named-only", recordedSeedUses: 1, recordedBeforeSeedUses: 0 });
  });

  test("seed and full teaching land on their timeline steps", () => {
    const steps = flattenTeaching(LESSONS, { ...OPTS, graph });
    const seedStep = steps.find((s) => s.id === "L1:1");
    expect(seedStep.meta.seeds.map((s) => s.name)).toEqual(["===", "!=="]);
    const fullStep = steps.find((s) => s.id === "L7:0");
    expect(new Set(fullStep.meta.fullTeaching.map((s) => s.name))).toEqual(new Set(["===", "!==", "=="]));
    const mysteryStep = steps.find((s) => s.id === "L7:mystery");
    expect(mysteryStep.meta.seeds).toEqual([
      expect.objectContaining({ name: "==", seedKind: "named-only", fullTeaching: "L7:0" }),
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
    remap.set("L1:1", "L1:0"); // seed concept moves
    remap.set("L7:0", "L7:1"); // full teaching moves
    const { graph: remapped } = remapGraph(graph, remap);
    const byName = Object.fromEntries(remapped.teaching.nameSeeds.map((s) => [s.name, s]));
    expect(byName["==="].seededAt).toBe("L1:0");
    expect(byName["==="].fullTeaching).toBe("L7:1");
    expect(byName["=="].seededAt).toBe("L7:mystery"); // step id, lesson-scoped
    expect(byName["=="].fullTeaching).toBe("L7:1");
    expect(byName["==="].meaning).toContain("No conversion");

    remap.delete("L7:0");
    const droppedResult = remapGraph(graph, remap);
    const droppedByName = Object.fromEntries(droppedResult.graph.teaching.nameSeeds.map((s) => [s.name, s]));
    expect(droppedByName["==="].fullTeaching).toBeNull();
    expect(droppedResult.dropped).toContain("L7:0");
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

  test("validate reports the teaching structure with no code-name warnings", () => {
    const { status, out } = runCli(["validate"]);
    expect(status).toBe(0);
    expect(out).toContain("mystery payoff:");
    expect(out).toContain("L1 C3");
    expect(out).toContain("L7 C3");
    expect(out).toContain("354 teaching steps");
    expect(out).toContain("full step coverage in 16/16 lessons");
    expect(out).toContain("seeded name: === seed at L1 C2");
    expect(out).toContain("full teaching L7 C1");
    expect(out).toContain("seeded name: == named-only at L7 mystery");
    expect(out).toContain("14 recorded uses edges");
    expect(out).toContain("0 error(s), 0 curriculum warning(s)");
    expect(out).toContain("0 code-name warning(s) from 224 scanned code fields");
    expect(out).toContain("16 recorded allowed seed use(s)");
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
    // Synthetic forward-reference and use-before-seed warnings: all warn, none block.
    curriculumOnly.edges.push({ from: "L1:0", to: "L7:0", names: ["widget"], kind: "uses", source: "explicit" });
    curriculumOnly.edges.push({ from: "L1:0", to: "L7:0", names: ["==="], kind: "uses", source: "explicit" });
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
    expect(out).toContain("14 recorded uses edges");
    expect(out).toContain("teaching steps");
    expect(out).not.toContain("dropped stale graph entries");
    expect(out).toContain("seeded name: === seed at L1 C2");
    expect(out).toContain("0 recorded use-before-seed");
    expect(out).toContain("16 recorded allowed seed use(s)");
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


describe("code-name audit", () => {
  function syntheticLessons(concepts) {
    return [{
      id: 1,
      title: "Synthetic",
      sugarPreview: { text: "sugar", code: "var shown = 1;" },
      concepts,
      exerciseTask: "do it",
      starter: "var start = 1;",
      solutions: [{ title: "sol", code: "var done = 1;" }],
      checklist: ["rule"],
      realTalk: "talk",
      quiz: [{ q: "q?", options: ["a"], answer: 0, tests: concepts[0].heading }],
    }];
  }
  function syntheticGraph(nodes) {
    return migrateGraph({
      version: 2,
      nodes,
      overrides: {},
      edges: [],
      teaching: {
        lessons: {
          1: {
            mystery: { resolvedBy: ["L1:0"], usesNames: [], source: "explicit" },
            sugarPreview: { previews: ["L1:0"], source: "explicit" },
            exercise: { practises: ["L1:0"], source: "explicit" },
          },
        },
        nameSeeds: [],
      },
    }, null);
  }
  const opts = { mysteries: { 1: { q: "why?", code: "var mysteryValue = 1;" } }, exerciseCheckLessonIds: [1] };
  const joinConcept = {
    heading: "arguments holds the actual values passed",
    text: "arguments",
    purpose: "watch",
    code: "function joinArguments() { return arguments.length; }\nconsole.log(joinArguments.length);",
  };

  test("untaught built-in property in code warns: joinArguments.length", () => {
    const lessons = syntheticLessons([
      { heading: "A function is a callable object", text: "object", purpose: "watch", code: "function add(a, b) { return a + b; }" },
      joinConcept,
    ]);
    const checked = teachingChecks(lessons, syntheticGraph({ "L1:0": { newNames: [{ name: "function object", glossed: false }] } }), opts);
    const warning = checked.problems.find((p) => p.name === "function.length");
    expect(warning.kind).toBe("untaught-code-name");
    expect(warning.nodeId).toBe("L1:1");
    expect(warning.field).toBe("code");
    expect(warning.line).toBe(2);
    expect(warning.severity).toBe("warn");
  });

  test("recorded teaching before the spend passes", () => {
    const lessons = syntheticLessons([
      { heading: "A function is a callable object", text: "built-in length", purpose: "watch", code: "function add(a, b) { return a + b; }\nconsole.log(add.length);" },
      joinConcept,
    ]);
    const checked = teachingChecks(lessons, syntheticGraph({
      "L1:0": { newNames: [{ name: "function object", glossed: false }, { name: "function.length", glossed: true }] },
      "L1:1": { newNames: [{ name: "arguments", glossed: false }, { name: "arguments.length", glossed: true }] },
    }), opts);
    expect(checked.problems.filter((p) => p.kind.includes("code-name"))).toEqual([]);
  });

  test("use before recorded teaching warns", () => {
    const lessons = syntheticLessons([
      joinConcept,
      { heading: "Built-in length lands here", text: "length", purpose: "watch", code: "function add(a, b) { return a + b; }" },
    ]);
    const checked = teachingChecks(lessons, syntheticGraph({
      "L1:0": { newNames: [{ name: "arguments", glossed: false }] },
      "L1:1": { newNames: [{ name: "function.length", glossed: true }] },
    }), opts);
    const warning = checked.problems.find((p) => p.name === "function.length");
    expect(warning.kind).toBe("code-name-before-teaching");
    expect(warning.reason).toContain("before it is taught");
  });

  test("removing a shipped seed or teaching record brings the warning back", () => {
    const withoutArrayLengthSeed = JSON.parse(JSON.stringify(GRAPH));
    withoutArrayLengthSeed.teaching.nameSeeds =
      withoutArrayLengthSeed.teaching.nameSeeds.filter((seed) => seed.name !== "array.length");
    const seedChecked = teachingChecks(LESSONS, migrateGraph(withoutArrayLengthSeed, TEACHING_SEED), OPTS);
    expect(seedChecked.problems.find((p) => p.name === "array.length").kind)
      .toBe("code-name-before-teaching");

    const withoutQueueMicrotask = JSON.parse(JSON.stringify(GRAPH));
    withoutQueueMicrotask.nodes["L12:6"].newNames =
      withoutQueueMicrotask.nodes["L12:6"].newNames.filter((n) => n.name !== "queueMicrotask");
    const recordChecked = teachingChecks(LESSONS, migrateGraph(withoutQueueMicrotask, TEACHING_SEED), OPTS);
    expect(recordChecked.problems.find((p) => p.name === "queueMicrotask").kind)
      .toBe("untaught-code-name");

    const withoutObjectAssign = JSON.parse(JSON.stringify(GRAPH));
    withoutObjectAssign.nodes["L3:3"].newNames =
      withoutObjectAssign.nodes["L3:3"].newNames.filter((n) => n.name !== "Object.assign");
    const assignChecked = teachingChecks(LESSONS, migrateGraph(withoutObjectAssign, TEACHING_SEED), OPTS);
    const assignWarning = assignChecked.problems.find((p) => p.name === "Object.assign");
    expect(assignWarning.kind).toBe("untaught-code-name");
    expect(assignWarning.nodeId).toBe("L3:3");
  });

  test("enumerable is seeded in Lesson 3 before Object.assign spends it", () => {
    const seed = TEACHING_SEED.nameSeeds.find((entry) => entry.name === "enumerable");
    expect(seed).toMatchObject({ seededAt: "L3:3", seedKind: "seed", fullTeaching: "L6:3" });
    expect(GRAPH.teaching.nameSeeds.find((entry) => entry.name === "enumerable")).toEqual(seed);
    const concept = LESSONS[2].concepts[3];
    expect(concept.heading).toBe("Callability is not a property");
    for (const phrase of [
      "own means directly on add itself",
      "enumerable is a true/false flag",
      "assignment-created description is enumerable",
      "engine-created length and name are non-enumerable",
      "Object.assign(target, source) is a built-in copy tool",
      "copies the source object's own enumerable properties into the target and returns the target",
      "lesson 6 teaches property flags in full",
    ]) {
      expect(concept.text.indexOf(phrase)).toBeGreaterThanOrEqual(0);
    }
    expect(concept.text.indexOf("enumerable is a true/false flag"))
      .toBeLessThan(concept.text.indexOf("Object.assign(target, source)"));
  });

  test("local variables and own properties do not warn", () => {
    const lessons = syntheticLessons([
      {
        heading: "Own names",
        text: "own",
        purpose: "watch",
        code: "var box = { length: 3, push: function () { return 1; } };\nbox.description = 'mine';\nconsole.log(box.length, box.description, box.push());",
      },
    ]);
    const checked = teachingChecks(lessons, syntheticGraph({ "L1:0": { newNames: [] } }), opts);
    expect(checked.problems.filter((p) => p.kind.includes("code-name"))).toEqual([]);
  });

  test("broken catalog data is an error, curriculum warnings are not", () => {
    const lessons = syntheticLessons([{ heading: "Plain", text: "plain", purpose: "watch", code: "var x = 1;" }]);
    const checked = teachingChecks(lessons, syntheticGraph({ "L1:0": { newNames: [] } }), {
      ...opts,
      codeNameCatalog: [
        null,
        { name: "widget", kind: "global", aliases: ["widget"], taughtAt: "L99:0" },
        { name: "widget", kind: "global", aliases: ["widget"] },
      ],
    });
    expect(checked.problems.filter((p) => p.kind === "code-name-catalog-broken").length).toBe(3);
    expect(blockingProblems(checked).length).toBe(3);
  });
});


describe("code-name scanner shapes", () => {
  test("chained receivers, arrow callback hints and arguments.length are scanned", async () => {
    const { scanCodeNames } = await import("../src/studio/codeNames.js");
    expect(scanCodeNames("box.items.push(1); user.name.toUpperCase(); x.y.then();").map((u) => u.name))
      .toEqual(["Array.prototype.push", "String.prototype.toUpperCase", "Promise.then"]);
    expect(scanCodeNames("(callback) => callback.length").map((u) => u.name)).toEqual(["function.length"]);
    expect(scanCodeNames("function f() { return arguments.length; }").map((u) => u.name))
      .toContain("arguments.length");
    expect(scanCodeNames("names.filter((name) => name.length > 3)").map((u) => u.name))
      .toContain("string.length");
  });
});
