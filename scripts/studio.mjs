#!/usr/bin/env node
// Concept Studio CLI, merge an exported edit back into src/data/lessons.js.
//
//   node scripts/studio.mjs merge concept-studio-export.json [--dry-run]
//   node scripts/studio.mjs validate [concept-graph.json]
//
// concept-graph.json is v2: the v1 concept nodes/edges/newNames plus a
// `teaching` section (mystery resolution, sugar previews, exercise
// practise per lesson, and nameSeeds: seed meaning vs full teaching for
// names used before they are taught). v1 graph files and v1 exports still load; they
// are migrated in memory with the curated seed and written back as v2.
//
// Guards, in order (see plan/concept-studio/plan.md):
//   1. baseline, lessons.js must be unchanged since the export
//   2. round-trip, the serializer must reproduce every concept block byte-for-byte
//   3. quiz tags, every tests: tag must resolve in the same-or-earlier lesson
//   4. graph errors, severity "error" problems (broken seed/edge or other
//      unresolvable reference) refuse the merge and fail validate;
//      curriculum warnings (forward refs, recorded use before a seed,
//      content gaps, late payoff) never block either command
//   5. verify, the rebuilt file is imported from disk and compared to the
//      intended result before it replaces anything.


import { readFileSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { rebuildSource, getConceptBlock, replaceQuizTests, rewriteConceptBlock, roundTrip } from "../src/studio/serialize.js";
import { blockingProblems, computeVerdict, migrateGraph, quizTagErrors, remapGraph, teachingChecks } from "../src/studio/model.js";
import { TEACHING_SEED } from "../src/studio/teachingSeed.js";
import { MYSTERIES } from "../src/data/mysteries.js";
import { getExerciseCheck } from "../src/lib/exerciseChecks.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");
const LESSONS_PATH = join(ROOT, "src", "data", "lessons.js");
const GRAPH_PATH = join(ROOT, "concept-graph.json");
const VERIFY_PATH = join(ROOT, "src", "data", ".lessons.studio-verify.js");

async function importLessons(path) {
  // Cache-buster so repeated merges in one process see fresh bytes.
  const mod = await import(pathToFileURL(path).href + "?t=" + Date.now() + Math.random());
  return mod.LESSONS;
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = canonical(value[key]);
    return out;
  }
  return value === undefined ? null : value;
}

function baselineOf(lessons) {
  return lessons.map((lesson) => ({
    id: lesson.id,
    concepts: lesson.concepts.map((c) => ({
      heading: c.heading,
      text: c.text,
      purpose: c.purpose,
      code: c.code,
      check: c.check ?? null,
      diagram: c.diagram ?? null,
    })),
  }));
}

function fail(message) {
  console.error("\n✗ MERGE ABORTED: " + message);
  process.exit(1);
}

function readExport(path) {
  const abs = resolve(process.cwd(), path);
  if (!existsSync(abs)) fail("export file not found: " + abs);
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(abs, "utf8"));
  } catch (err) {
    fail("export file is not valid JSON: " + err.message);
  }
  if (parsed.version !== 1 && parsed.version !== 2) fail("unsupported export version " + parsed.version);
  if (!parsed.baseline || !parsed.edited || !parsed.graph) fail("export is missing baseline/edited/graph");
  return parsed;
}

// ---------------------------------------------------------------------------

async function cmdMerge(exportPath, dryRun) {
  const exportFile = readExport(exportPath);

  // -- 1. baseline ----------------------------------------------------------
  const currentLessons = await importLessons(LESSONS_PATH);
  if (JSON.stringify(canonical(baselineOf(currentLessons))) !== JSON.stringify(canonical(exportFile.baseline.lessons))) {
    fail(
      "lessons.js changed since the export (or the export came from another file).\n" +
        "  Re-open the studio and export again, never merge a stale export."
    );
  }

  // -- 2. round-trip gate ---------------------------------------------------
  const source = readFileSync(LESSONS_PATH, "utf8");
  const gate = roundTrip(source);
  if (!gate.ok) {
    fail(
      "serializer round-trip gate failed:\n  " +
        gate.problems.map((p) => p.reason).join("\n  ") +
        "\n  lessons.js style drifted from what the serializer can reproduce; fix serialize.js first."
    );
  }
  const scan = gate.scan;
  const scanLessonIdxById = new Map(scan.lessons.map((l, i) => [l.id, i]));

  // -- build the intended result in memory ----------------------------------
  const resultLessons = currentLessons.map((lesson) => ({ ...lesson, concepts: lesson.concepts.slice() }));
  const byOrigin = new Map(); // "lessonId:index" -> concept object (identity)
  for (const lesson of currentLessons) {
    for (let i = 0; i < lesson.concepts.length; i += 1) {
      byOrigin.set(lesson.id + ":" + i, lesson.concepts[i]);
    }
  }

  const renames = []; // { from, to }
  const moves = [];   // { heading, fromLesson, toLesson }
  const fieldEdits = { heading: 0, text: 0, purpose: 0, code: 0 };
  const idRemap = new Map(); // origin id -> new id

  const editedLessons = exportFile.edited.lessons;
  if (editedLessons.length !== resultLessons.length) {
    fail("export has " + editedLessons.length + " lessons, lessons.js has " + resultLessons.length);
  }
  for (let li = 0; li < editedLessons.length; li += 1) {
    const editedLesson = editedLessons[li];
    if (editedLesson.id !== resultLessons[li].id) {
      fail("lesson order changed in export (" + editedLesson.id + " vs " + resultLessons[li].id + "), v1 cannot reorder lessons");
    }
    const nextConcepts = [];
    for (let ci = 0; ci < editedLesson.concepts.length; ci += 1) {
      const def = editedLesson.concepts[ci];
      const originKey = def.origin.lesson + ":" + def.origin.index;
      const originConcept = byOrigin.get(originKey);
      if (!originConcept) fail("export references unknown concept origin " + originKey);
      const concept = {
        ...originConcept,
        heading: def.heading,
        text: def.text,
        purpose: def.purpose,
        code: def.code,
      };
      if (def.origin.lesson !== editedLesson.id) {
        moves.push({ heading: def.heading, fromLesson: def.origin.lesson, toLesson: editedLesson.id });
      }
      if (originConcept.heading !== def.heading) {
        renames.push({ from: originConcept.heading, to: def.heading });
        fieldEdits.heading += 1;
      }
      if (originConcept.text !== def.text) fieldEdits.text += 1;
      if (originConcept.purpose !== def.purpose) fieldEdits.purpose += 1;
      if (originConcept.code !== def.code) fieldEdits.code += 1;
      idRemap.set("L" + def.origin.lesson + ":" + def.origin.index, "L" + editedLesson.id + ":" + ci);
      nextConcepts.push(concept);
    }
    if (nextConcepts.length === 0) fail("lesson " + editedLesson.id + " would end up with zero concepts");
    resultLessons[li].concepts = nextConcepts;
  }

  // Apply heading renames to quiz tags in memory, then check the gate.
  for (const lesson of resultLessons) {
    for (const item of lesson.quiz || []) {
      const hit = renames.find((r) => r.from === item.tests);
      if (hit) item.tests = hit.to;
    }
  }
  const quizErrors = quizTagErrors(resultLessons);
  if (quizErrors.length > 0) {
    fail(
      "quiz-tag gate failed, fix these first (move the quiz item, move the concept back, or rename):\n  " +
        quizErrors.map((e) => e.reason).join("\n  ")
    );
  }

  // -- rebuild the file -----------------------------------------------------
  let newSource = source;
  if (renames.length > 0) {
    const patched = replaceQuizTests(newSource, renames);
    newSource = patched.source;
    console.log("quiz tags rewritten for " + renames.length + " renamed heading(s): " + patched.replaced + " tag(s)");
  }

  const perLessonBlocks = scan.lessons.map((_, li) => null);
  const editedLessonsById = new Map(editedLessons.map((l) => [l.id, l]));
  for (const [lessonId, editedLesson] of editedLessonsById) {
    const li = scanLessonIdxById.get(lessonId);
    perLessonBlocks[li] = editedLesson.concepts.map((def) => {
      const originLi = scanLessonIdxById.get(def.origin.lesson);
      const block = getConceptBlock(source, scan, originLi, def.origin.index);
      return rewriteConceptBlock(
        block,
        { heading: def.heading, text: def.text, purpose: def.purpose, code: def.code },
        scan.eol
      );
    });
  }
  newSource = rebuildSource(newSource, perLessonBlocks);

  // -- 4. verify by importing the rebuilt text ------------------------------
  writeFileSync(VERIFY_PATH, newSource);
  let verifiedLessons;
  try {
    verifiedLessons = await importLessons(VERIFY_PATH);
  } catch (err) {
    unlinkSync(VERIFY_PATH);
    fail("rebuilt file does not even import: " + err.message);
  }
  const expected = canonical(resultLessons);
  const actual = canonical(verifiedLessons);
  if (JSON.stringify(expected) !== JSON.stringify(actual)) {
    // Surface the first divergence for debugging.
    const a = JSON.stringify(expected);
    const b = JSON.stringify(actual);
    let d = 0;
    while (a[d] === b[d]) d += 1;
    unlinkSync(VERIFY_PATH);
    fail(
      "verification failed, the rebuilt file does not match the intended result.\n" +
        "  first divergence at JSON char " +
        d +
        ":\n  expected …" +
        a.slice(Math.max(0, d - 60), d + 60) +
        "…\n  actual   …" +
        b.slice(Math.max(0, d - 60), d + 60) +
        "…"
    );
  }
  unlinkSync(VERIFY_PATH);

  // -- sidecar graph with remapped ids --------------------------------------
  // Migrate first (v1 exports gain the seeded teaching refs), then remap
  // every concept id, teaching references included, to its new position.
  let migrated;
  try {
    migrated = migrateGraph(exportFile.graph, TEACHING_SEED);
  } catch (err) {
    fail("export graph cannot be migrated: " + err.message);
  }
  // Graph-error gate, part 1: check the exported graph in origin-id
  // space, before remap drops or nulls unresolvable references, so a
  // broken seed/edge in the export cannot be silently dropped into a
  // warning. Only severity "error" blocks; curriculum warnings pass.
  const originErrors = blockingProblems(teachingChecks(currentLessons, migrated, teachingOptions(currentLessons)));
  if (originErrors.length > 0) {
    fail(
      "graph error gate failed, broken seed/edge/reference records in the export must be fixed first " +
        "(curriculum warnings do not block):\n  " +
        originErrors.map((e) => e.kind + ": " + e.reason).join("\n  ")
    );
  }
  const remapped = remapGraph(migrated, idRemap);
  const sidecar = { ...remapped.graph, updatedAt: new Date().toISOString() };
  const nodes = sidecar.nodes;
  const overrides = sidecar.overrides;
  const edges = sidecar.edges;
  const dropped = [...new Set(remapped.dropped)];

  // -- report + write --------------------------------------------------------
  const verdictTotals = { unmarked: 0, ok: 0, consolidation: 0, heavy: 0, violation: 0 };
  const flatOrder = [];
  for (const lesson of resultLessons) {
    for (let i = 0; i < lesson.concepts.length; i += 1) flatOrder.push("L" + lesson.id + ":" + i);
  }
  for (const id of flatOrder) {
    const entry = nodes[id];
    verdictTotals[computeVerdict(entry ? entry.newNames : [], overrides[id] || null)] += 1;
  }

  // Graph-error gate, part 2: the remapped sidecar against the merged
  // lessons. A seed whose full teaching was deleted in the edit lands
  // here as seed-full-missing, a seeded edge whose teacher vanished as
  // seed-full-mismatch; both refuse the merge before anything writes.
  const teaching = teachingChecks(resultLessons, sidecar, teachingOptions(resultLessons));
  const mergeErrors = blockingProblems(teaching);
  if (mergeErrors.length > 0) {
    fail(
      "graph error gate failed, broken seed/edge/reference records after the merge must be fixed first " +
        "(curriculum warnings do not block):\n  " +
        mergeErrors.map((e) => e.kind + ": " + e.reason).join("\n  ")
    );
  }

  console.log("");
  console.log("merge plan verified" + (dryRun ? " (dry run, nothing written)" : ""));
  console.log("  lessons: " + resultLessons.length + ", concepts: " + flatOrder.length);
  console.log("  moved across lessons: " + (moves.length ? moves.map((m) => "L" + m.fromLesson + "→L" + m.toLesson + " " + m.heading).join(" | ") : "none"));
  console.log("  field edits: heading " + fieldEdits.heading + ", text " + fieldEdits.text + ", purpose " + fieldEdits.purpose + ", code " + fieldEdits.code);
  console.log("  verdicts: " + verdictTotals.ok + " ok · " + verdictTotals.consolidation + " consolidation · " + verdictTotals.heavy + " heavy · " + verdictTotals.violation + " violation · " + verdictTotals.unmarked + " unmarked");
  const countKind = (kind) => teaching.problems.filter((p) => p.kind === kind).length;
  console.log(
    "  graph v2: " + edges.length + " recorded uses edges, " + teaching.steps.length + " teaching steps, " +
      countKind("forward-ref") + " recorded forward ref(s), " + countKind("orphan-name") + " recorded orphan name(s), " +
      countKind("cycle") + " cycle(s), " + countKind("mystery-late-payoff") + " late mystery payoff(s), " +
      countKind("mystery-unresolved") + " unresolved mystery(ies), " + countKind("exercise-untaught") + " exercise-untaught, " +
      countKind("use-before-seed") + " recorded use-before-seed, " + (teaching.infos || []).filter((i) => i.kind.indexOf("code-name-") !== 0).length + " recorded allowed seed use(s), " +
      (teaching.codeNames ? teaching.codeNames.warnings : 0) + " code-name warning(s) from " + (teaching.codeNames ? teaching.codeNames.scannedFields : 0) + " scanned code fields, " +
      "0 error(s), " + teaching.problems.filter((p) => p.severity === "warn").length + " curriculum warning(s)"
  );
  for (const seed of teaching.nameSeeds || []) {
    console.log("  seeded name: " + seedLine(seed));
  }
  if (dropped.length) console.log("  dropped stale graph entries: " + dropped.join(", "));

  if (!dryRun) {
    writeFileSync(LESSONS_PATH, newSource);
    writeFileSync(GRAPH_PATH, JSON.stringify(sidecar, null, 2) + "\n");
    console.log("");
    console.log("✓ wrote " + relativeDisplay(LESSONS_PATH) + " (" + newSource.length + " bytes)");
    console.log("✓ wrote " + relativeDisplay(GRAPH_PATH));
    console.log("  refresh the studio page to continue from the new state; run `bun test` to confirm.");
  }
}

function relativeDisplay(path) {
  return path.replace(ROOT + "\\", "").replace(ROOT + "/", "");
}

// ---------------------------------------------------------------------------

// One line per seeded name: seed point and kind, full teaching, and how
// recorded uses currently read against them. Seed counts are recorded
// uses (edges / usesNames); the code-name audit separately scans code.
function seedLine(seed) {
  const bits = [
    seed.name + " " + (seed.seedKind === "named-only" ? "named-only" : "seed") + " at " + seed.seededAtLabel,
    "full teaching " + seed.fullTeachingLabel,
    seed.recordedSeedUses + " recorded allowed seed use(s)",
  ];
  if (seed.recordedBeforeSeedUses) bits.push(seed.recordedBeforeSeedUses + " recorded use(s) before seed");
  if (seed.status === "content-gap") bits.push("content gap");
  if (seed.status === "broken") bits.push("BROKEN seed record");
  return bits.join(" · ") + ", " + (seed.meaning || "no meaning recorded");
}

function teachingOptions(lessons) {
  return {
    mysteries: MYSTERIES,
    exerciseCheckLessonIds: lessons.filter((lesson) => getExerciseCheck(lesson.id)).map((lesson) => lesson.id),
  };
}

async function cmdValidate(graphPathArg) {
  const lessons = await importLessons(LESSONS_PATH);
  const source = readFileSync(LESSONS_PATH, "utf8");

  const gate = roundTrip(source);
  if (!gate.ok) {
    console.error("✗ round-trip gate FAILED:");
    for (const p of gate.problems) console.error("  " + p.reason);
    process.exit(1);
  }
  console.log("✓ round-trip gate: all concept blocks reproduce byte-for-byte");

  const quizErrors = quizTagErrors(lessons);
  if (quizErrors.length > 0) {
    console.error("✗ quiz-tag errors:");
    for (const e of quizErrors) console.error("  " + e.reason);
    process.exit(1);
  }
  console.log("✓ quiz tags: every tests: tag resolves to this-or-earlier lesson");

  const graphPath = graphPathArg ? resolve(process.cwd(), graphPathArg) : GRAPH_PATH;
  const graphLabel = graphPathArg || "concept-graph.json";
  let graph;
  if (existsSync(graphPath)) {
    let raw;
    try {
      raw = JSON.parse(readFileSync(graphPath, "utf8"));
    } catch (err) {
      console.error("✗ " + graphLabel + " is not valid JSON: " + err.message);
      process.exit(1);
    }
    try {
      graph = migrateGraph(raw, TEACHING_SEED);
    } catch (err) {
      console.error("✗ " + graphLabel + ": " + err.message);
      process.exit(1);
    }
    if (raw.version === 1) {
      console.log("– " + graphLabel + " is v1; migrated to v2 in memory (a merge writes v2 back)");
    }
  } else if (graphPathArg) {
    console.error("✗ graph file not found: " + graphPath);
    process.exit(1);
  } else {
    console.log("– no concept-graph.json yet; checking against the seeded teaching references");
    graph = migrateGraph({ version: 2, nodes: {}, overrides: {}, edges: [] }, TEACHING_SEED);
  }
  const teaching = teachingChecks(lessons, graph, teachingOptions(lessons));
  for (const p of teaching.problems) {
    if (p.kind === "quiz-tag") continue; // already gated above
    if (p.severity === "error") console.error("✗ " + p.kind + ": " + p.reason);
    else console.log("⚠ " + p.kind + ": " + p.reason);
  }
  for (const info of teaching.infos || []) {
    console.log("ℹ " + info.kind + ": " + info.reason);
  }
  for (const seed of teaching.nameSeeds || []) {
    console.log("  seeded name: " + seedLine(seed));
  }
  const payoffLine = teaching.payoffs
    .map((p) => "L" + p.lessonId + " " + (p.payoff === null ? (p.broken ? "broken" : p.movedEarlier && !p.movedLater ? "resolved-before-mystery" : p.moved ? "moved" : "unresolved") : "C" + p.payoff))
    .join(" · ");
  console.log("  mystery payoff: " + payoffLine);
  const covered = teaching.coverage.filter(
    (c) => c.mystery && c.sugar && c.concepts > 0 && c.exercise && c.checker && c.solutions && c.rules && c.model && c.quiz > 0
  ).length;
  const errors = blockingProblems(teaching);
  const warnings = teaching.problems.filter((p) => p.severity === "warn").length;
  const summary =
    graphLabel + " v" + graph.version + ": " + (graph.edges || []).length + " recorded uses edges, " +
    teaching.steps.length + " teaching steps, full step coverage in " + covered + "/" + lessons.length + " lessons, " +
    errors.length + " error(s), " + warnings + " curriculum warning(s), " +
    (teaching.infos || []).filter((i) => i.kind.indexOf("code-name-") !== 0).length + " recorded allowed seed use(s), " +
    (teaching.codeNames ? teaching.codeNames.warnings : 0) + " code-name warning(s) from " +
    (teaching.codeNames ? teaching.codeNames.scannedFields : 0) + " scanned code fields";
  if (errors.length > 0) {
    console.error("✗ " + summary);
    console.error("  broken seed/edge/reference records must be fixed; curriculum warnings alone would not fail validate.");
    process.exit(1);
  }
  console.log("✓ " + summary);
}

// ---------------------------------------------------------------------------

const [command, ...rest] = process.argv.slice(2);
if (command === "merge") {
  const target = rest.find((a) => !a.startsWith("--"));
  const dryRun = rest.includes("--dry-run");
  if (!target) {
    console.error("usage: node scripts/studio.mjs merge <export.json> [--dry-run]");
    process.exit(2);
  }
  cmdMerge(target, dryRun).catch((err) => fail(err.stack || err.message));
} else if (command === "validate") {
  cmdValidate(rest.find((a) => !a.startsWith("--"))).catch((err) => {
    console.error(err.stack || err.message);
    process.exit(1);
  });
} else {
  console.error("Concept Studio CLI");
  console.error("  node scripts/studio.mjs merge <export.json> [--dry-run]");
  console.error("  node scripts/studio.mjs validate [concept-graph.json]");
  process.exit(2);
}
