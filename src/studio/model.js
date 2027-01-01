import { CODE_NAME_CATALOG, catalogEntry, scanCodeNames } from "./codeNames.js";

// Pure model for the Concept Studio: identity, verdicts, order checks.
// No React, no DOM, no Node APIs, shared by the studio page, the CLI and tests.
//
// Identity scheme: a concept's id is "L{lessonId}:{index}" where index is the
// concept's position in its lesson AT LOAD TIME (its "origin"). Moving and
// reordering never changes an origin id inside a session; scripts/studio.mjs
// remaps ids to the new positions when the merge is written.

export function conceptId(lessonId, index) {
  return "L" + lessonId + ":" + index;
}

export function parseConceptId(id) {
  var m = /^L(\d+):(\d+)$/.exec(id);
  if (!m) throw new Error("Bad concept id: " + id);
  return { lessonId: Number(m[1]), index: Number(m[2]) };
}

// A flat, ordered model: every concept carries its origin id, its current
// lesson and its current index (which may differ from the origin after moves).
export function flatten(lessons) {
  var out = [];
  for (var li = 0; li < lessons.length; li += 1) {
    var lesson = lessons[li];
    for (var ci = 0; ci < lesson.concepts.length; ci += 1) {
      var concept = lesson.concepts[ci];
      out.push({
        id: conceptId(lesson.id, ci),
        lessonId: lesson.id,
        index: ci,
        order: out.length,
        heading: concept.heading,
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Verdicts
//
// newNames: array of { name, glossed }, a "core" name is a genuinely new
// idea the section teaches; a "glossed" name rides along with a one-line
// explanation and gets its real treatment later (or nowhere).

export var VERDICTS = {
  unmarked: { key: "unmarked", label: "Unmarked", color: "#64748b", hint: "No new-name list recorded yet." },
  ok: { key: "ok", label: "1 new idea", color: "#059669", hint: "Exactly one core new name, the clean shape." },
  consolidation: { key: "consolidation", label: "0 new: consolidation", color: "#0284c7", hint: "Pure combination of earlier concepts, by design." },
  heavy: { key: "heavy", label: "1 idea, heavy names", color: "#d97706", hint: "One core idea with glossed names riding along." },
  violation: { key: "violation", label: "2+ new ideas", color: "#e11d48", hint: "Multiple core new names in one section, split it." },
};

export function computeVerdict(newNames, override) {
  if (override && VERDICTS[override] && override !== "unmarked") return override;
  if (override === "unmarked") return "unmarked";
  var list = newNames || [];
  var core = 0;
  var glossed = 0;
  for (var i = 0; i < list.length; i += 1) {
    if (list[i].glossed) glossed += 1;
    else core += 1;
  }
  if (list.length === 0) return "unmarked";
  if (core === 0) return "consolidation";
  if (core === 1 && glossed === 0) return "ok";
  if (core === 1) return "heavy";
  return "violation";
}

// ---------------------------------------------------------------------------
// Edges and order checks
//
// An edge { from, to, names } says: concept `from` USES the names that
// concept `to` teaches. `to: null` marks a name that no concept teaches.
// A forward reference is an edge whose teacher comes AFTER its user in the
// current global order, a name used before its lesson.

export function edgeErrors(edges, flat) {
  var byId = {};
  for (var i = 0; i < flat.length; i += 1) byId[flat[i].id] = flat[i];
  var problems = [];
  var seen = {};
  for (var e = 0; e < (edges || []).length; e += 1) {
    var edge = edges[e];
    var sig =
      edge.from +
      "->" +
      (edge.to === null || edge.to === undefined ? "null:" + (edge.names || []).join(",") : edge.to);
    if (seen[sig]) continue;
    seen[sig] = true;
    var user = byId[edge.from];
    if (!user) {
      problems.push({ kind: "broken-edge", edge: edge, reason: "Edge starts at unknown concept " + edge.from });
      continue;
    }
    if (edge.to === null || edge.to === undefined) {
      problems.push({
        kind: "orphan-name",
        edge: edge,
        user: user,
        reason:
          (edge.names || []).join(", ") + " used here but no concept teaches it, give it a homeland or fold it into this section's own list.",
      });
      continue;
    }
    var teacher = byId[edge.to];
    if (!teacher) {
      problems.push({ kind: "broken-edge", edge: edge, reason: "Edge points at unknown concept " + edge.to });
      continue;
    }
    if (teacher.order > user.order) {
      problems.push({
        kind: "forward-ref",
        edge: edge,
        user: user,
        teacher: teacher,
        reason:
          user.heading + " uses " + (edge.names || []).join(", ") + " before " + teacher.heading + " teaches it.",
      });
    }
  }
  return problems;
}

export function findCycles(edges) {
  var adj = {};
  var nodes = {};
  for (var i = 0; i < (edges || []).length; i += 1) {
    var e = edges[i];
    if (!e.to) continue;
    (adj[e.from] = adj[e.from] || []).push(e.to);
    nodes[e.from] = true;
    nodes[e.to] = true;
  }
  var state = {}; // 1 = visiting, 2 = done
  var stack = [];
  var cycles = [];
  function visit(id) {
    if (state[id] === 2) return false;
    if (state[id] === 1) {
      var at = stack.indexOf(id);
      cycles.push(stack.slice(at).concat([id]));
      return true;
    }
    state[id] = 1;
    stack.push(id);
    var next = adj[id] || [];
    for (var k = 0; k < next.length; k += 1) visit(next[k]);
    stack.pop();
    state[id] = 2;
    return false;
  }
  for (var id in nodes) visit(id);
  return cycles;
}

// ---------------------------------------------------------------------------
// Quiz tags, mirrors tests/content.test.js exactly: a quiz item's `tests`
// must name a concept heading taught in the same or an earlier lesson.
// `lessons` is the CURRENT (possibly rearranged) lesson array.

export function quizTagErrors(lessons) {
  var taught = {};
  var errors = [];
  for (var li = 0; li < lessons.length; li += 1) {
    var lesson = lessons[li];
    if (!lesson.concepts) continue;
    for (var c = 0; c < lesson.concepts.length; c += 1) {
      taught[lesson.concepts[c].heading] = true;
    }
    for (var q = 0; q < (lesson.quiz || []).length; q += 1) {
      var tag = lesson.quiz[q].tests;
      if (typeof tag !== "string" || !taught[tag]) {
        errors.push({
          lessonId: lesson.id,
          quizIndex: q,
          tag: tag,
          reason:
            "Lesson " + lesson.id + " quiz " + (q + 1) + " tests \"" + tag + "\", not taught in this or an earlier lesson.",
        });
      }
    }
  }
  return errors;
}

// ---------------------------------------------------------------------------
// Whole teaching structure (graph v2)
//
// The learner meets more than concepts, in this order per lesson: Mystery,
// Sugar first, each Concept (with its inline Quick check attached), the
// Exercise (solutions and the answer checker ride as metadata, they are
// part of that step), Rules (checklist plus Real talk), the Final Check
// quiz items, and My note. flattenTeaching models that timeline as typed
// nodes with typed references:
//
//   mystery       resolvedBy -> concept(s), uses-name -> teacher concept
//   sugar         previews   -> concept(s) that take the spelling apart
//   concept       uses       -> teacher concept (the v1 edges, unchanged)
//   quick-check   tests      -> its own concept (structural)
//   exercise      practises  -> concept(s)
//   quiz          tests      -> concept named by the item's tests: tag
//   model         recalls    -> every concept in the lesson (structural)
//
// Mystery resolution, sugar previews and exercise practise live in the
// graph file under `teaching.lessons["{lessonId}"]` because they cannot be
// inferred reliably from headings. Each entry carries a `source`
// ("explicit" for curated data, "inferred" for structural derivation) so
// the UI never presents a guess as a fact. Concept ids in those entries
// are origin ids, exactly like nodes/edges, and remapGraph rewrites them
// when a merge moves concepts.

export var STEP_TYPES = {
  mystery: { key: "mystery", label: "Mystery", color: "#b45309" },
  sugar: { key: "sugar", label: "Sugar first", color: "#7c3aed" },
  concept: { key: "concept", label: "Concept", color: "#334155" },
  "quick-check": { key: "quick-check", label: "Quick check", color: "#0284c7" },
  exercise: { key: "exercise", label: "Exercise", color: "#059669" },
  rules: { key: "rules", label: "Rules", color: "#64748b" },
  quiz: { key: "quiz", label: "Final Check", color: "#e11d48" },
  model: { key: "model", label: "My note", color: "#0f766e" },
};

export var GRAPH_VERSION = 2;

function cloneJson(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

// Migrate a v1 graph to v2 (or normalize a v2 graph) without losing any
// concept id, newNames entry, override, edge or layout entry. `seed` is
// the curated teaching references used only when the graph carries none
// yet; a graph that already has teaching data keeps its own.
export function migrateGraph(graph, seed) {
  if (!graph || typeof graph !== "object") throw new Error("graph is not an object");
  if (graph.version !== 1 && graph.version !== 2) {
    throw new Error("unsupported concept-graph version " + graph.version);
  }
  var out = cloneJson(graph);
  out.version = GRAPH_VERSION;
  if (graph.version === 1) out.migratedFrom = 1;
  out.nodes = out.nodes || {};
  out.overrides = out.overrides || {};
  out.edges = (out.edges || []).map(function (edge) {
    // Type the v1 edges in place; from/to/names are preserved verbatim.
    if (!edge.kind) edge.kind = "uses";
    if (!edge.source) edge.source = "explicit";
    return edge;
  });
  out.layout = out.layout || {};
  out.layout.positions = out.layout.positions || {};
  out.layout.collapsedLessons = out.layout.collapsedLessons || [];
  if (!out.teaching || !out.teaching.lessons || Object.keys(out.teaching.lessons).length === 0) {
    // Seeded names already on the graph survive even when the per-lesson
    // teaching refs still need seeding.
    var existingNameSeeds = out.teaching ? out.teaching.nameSeeds : undefined;
    out.teaching = seed ? cloneJson(seed) : { lessons: {} };
    if (existingNameSeeds !== undefined) out.teaching.nameSeeds = existingNameSeeds;
  }
  out.teaching.lessons = out.teaching.lessons || {};
  // Name seeds (seed meaning vs full teaching, below) arrived after the
  // first v2 graphs: a graph with teaching lessons but no nameSeeds key
  // backfills from the seed, while an explicit empty list is a deliberate
  // "no seeded names" and is respected.
  if (out.teaching.nameSeeds === undefined) {
    out.teaching.nameSeeds = seed && seed.nameSeeds ? cloneJson(seed.nameSeeds) : [];
  }
  return out;
}

export function emptyGraph(seed) {
  return migrateGraph({ version: 2, nodes: {}, overrides: {}, edges: [], layout: {} }, seed);
}

// Rewrite every concept id in a graph through `idRemap` (Map or plain
// object, origin id -> new id). Entries whose id has no mapping are
// dropped and reported, matching the merge CLI's long-standing behaviour
// for stale entries. Teaching references to a dropped concept are
// removed (a uses-name keeps its name with taughtBy: null, so the check
// still surfaces it instead of silently forgetting the name).
export function remapGraph(graph, idRemap) {
  var get = function (id) {
    if (id === null || id === undefined) return null;
    if (idRemap && typeof idRemap.get === "function") return idRemap.get(id) || null;
    return (idRemap && idRemap[id]) || null;
  };
  var dropped = [];
  var nodes = {};
  Object.keys(graph.nodes || {}).forEach(function (id) {
    var next = get(id);
    if (!next) dropped.push(id);
    else nodes[next] = cloneJson(graph.nodes[id]);
  });
  var overrides = {};
  Object.keys(graph.overrides || {}).forEach(function (id) {
    var next = get(id);
    if (!next) dropped.push(id);
    else overrides[next] = graph.overrides[id];
  });
  var positions = {};
  var layout = graph.layout || {};
  Object.keys(layout.positions || {}).forEach(function (id) {
    var next = get(id);
    if (next) positions[next] = cloneJson(layout.positions[id]);
  });
  var edges = [];
  (graph.edges || []).forEach(function (edge) {
    var from = get(edge.from);
    if (!from) {
      dropped.push(edge.from);
      return;
    }
    var copy = cloneJson(edge);
    copy.from = from;
    copy.to = get(edge.to);
    edges.push(copy);
  });
  var remapList = function (ids) {
    var out = [];
    (ids || []).forEach(function (id) {
      var next = get(id);
      if (next) out.push(next);
      else dropped.push(id);
    });
    return out;
  };
  var teachingLessons = {};
  var sourceLessons = (graph.teaching && graph.teaching.lessons) || {};
  Object.keys(sourceLessons).forEach(function (lessonKey) {
    var entry = cloneJson(sourceLessons[lessonKey]) || {};
    if (entry.mystery) {
      entry.mystery.resolvedBy = remapList(entry.mystery.resolvedBy);
      entry.mystery.usesNames = (entry.mystery.usesNames || []).map(function (item) {
        return { name: item.name, taughtBy: get(item.taughtBy) };
      });
    }
    if (entry.sugarPreview) entry.sugarPreview.previews = remapList(entry.sugarPreview.previews);
    if (entry.exercise) entry.exercise.practises = remapList(entry.exercise.practises);
    teachingLessons[lessonKey] = entry;
  });
  // Name seeds remap like every other concept reference. A seededAt that
  // names a teaching step ("L7:mystery") is lesson-scoped, not a concept,
  // so it passes through; a dropped concept id becomes null so the check
  // surfaces the broken seed instead of silently forgetting the name.
  var remapSeedRef = function (id) {
    if (id === null || id === undefined) return null;
    if (!/^L\d+:\d+$/.test(id)) return id;
    var next = get(id);
    if (!next) dropped.push(id);
    return next;
  };
  var nameSeeds = (((graph.teaching || {}).nameSeeds) || []).map(function (seedEntry) {
    var copy = cloneJson(seedEntry) || {};
    copy.seededAt = remapSeedRef(copy.seededAt);
    copy.fullTeaching = remapSeedRef(copy.fullTeaching);
    return copy;
  });
  // Preserve any other teaching keys the graph carries; only lessons and
  // nameSeeds hold concept ids that need rewriting.
  var teaching = cloneJson(graph.teaching || {});
  teaching.lessons = teachingLessons;
  teaching.nameSeeds = nameSeeds;
  return {
    graph: {
      version: GRAPH_VERSION,
      updatedAt: graph.updatedAt || null,
      nodes: nodes,
      overrides: overrides,
      edges: edges,
      teaching: teaching,
      layout: { positions: positions, collapsedLessons: (layout.collapsedLessons || []).slice() },
    },
    dropped: dropped,
  };
}

function teachingEntry(graph, lessonId) {
  var lessons = (graph && graph.teaching && graph.teaching.lessons) || {};
  return lessons[String(lessonId)] || {};
}

function refList(kind, ids, source) {
  return (ids || []).map(function (id) {
    return { kind: kind, to: id, source: source || "explicit" };
  });
}

// ---------------------------------------------------------------------------
// Seeded names: seed meaning vs full teaching
//
// Some names must be usable long before their full treatment: === is
// spent all through lesson 1, but equality is lesson 7's subject. A
// graph entry under teaching.nameSeeds records that split explicitly:
//
//   { name, seededAt, seedKind, meaning, fullTeaching, source, note?,
//     contentGap? }
//
// seededAt is where the learner is first given enough to use the name:
// a concept id, or a teaching step id ("L7:mystery") when the name is
// only named there. seedKind "seed" means the seed carries a working
// meaning; "named-only" means the name is pointed at ("conversion-first,
// full rules in lesson 7") but not yet usable. fullTeaching is the
// concept that teaches it properly. Checks then read a recorded use
// three ways: before the seed is a forward warning, at/after the seed
// but before the full teaching is a recorded allowed seed use (info,
// not a warning), and after the full teaching is ordinary use. A contentGap
// string records honestly where the content itself does not yet live up
// to the seed (uses before it, meaning not spelled out) and surfaces as
// a warning until the content catches up. Seed-use counts are recorded
// counts (concept edges, mystery usesNames). The code-name audit below
// separately scans learner-facing code for catalogued built-in/API
// names, so a spend no edge records still warns.

export function nameSeedsOf(graph) {
  var seeds = graph && graph.teaching ? graph.teaching.nameSeeds : null;
  return Array.isArray(seeds) ? seeds : [];
}

// A recorded use name matches a seed when it is the name itself or the
// name plus a qualifier ("== coercion" is a use of ==). The qualifier
// must start with a space or bracket so === never matches the == seed.
export function seedForName(seeds, useName) {
  if (typeof useName !== "string") return null;
  for (var i = 0; i < (seeds || []).length; i += 1) {
    var name = seeds[i] && seeds[i].name;
    if (typeof name !== "string" || name === "") continue;
    if (useName === name) return seeds[i];
    if (useName.indexOf(name) === 0 && " ([{".indexOf(useName.charAt(name.length)) !== -1) return seeds[i];
  }
  return null;
}

function seedSummaryEntry(seedEntry) {
  return {
    name: seedEntry.name,
    seededAt: seedEntry.seededAt || null,
    seedKind: seedEntry.seedKind || "seed",
    meaning: seedEntry.meaning || null,
    fullTeaching: seedEntry.fullTeaching || null,
    source: seedEntry.source || "explicit",
  };
}

// Flatten lessons into the learner-order timeline of typed steps.
// options:
//   mysteries: { lessonId: mystery } from src/data/mysteries.js
//   graph: migrated graph (teaching refs, concept uses edges, newNames)
//   exerciseCheckLessonIds: array/Set of lesson ids with a checker harness
// Concepts may carry `originId` (the studio's rearranged view); without it
// the position id is the origin id. A step that the content does not have
// is still emitted with present: false, so coverage checks and the UI can
// show the hole instead of the step silently vanishing. My note is
// rendered for every lesson by the app, so it is present unless a lesson
// explicitly sets hasModel: false.
export function flattenTeaching(lessons, options) {
  var opts = options || {};
  var mysteries = opts.mysteries || {};
  var graph = opts.graph || null;
  var checkerIds = {};
  var checkerList = opts.exerciseCheckLessonIds || [];
  if (typeof checkerList.forEach === "function") {
    checkerList.forEach(function (id) { checkerIds[id] = true; });
  }
  var steps = [];
  // Heading -> concept id, for quiz tags. Later lessons overwrite earlier
  // ones only when the quiz resolver below picks the nearest preceding.
  var conceptNodes = [];
  lessons.forEach(function (lesson, lessonPos) {
    (lesson.concepts || []).forEach(function (concept, ci) {
      conceptNodes.push({
        id: concept.originId || conceptId(lesson.id, ci),
        lessonId: lesson.id,
        lessonPos: lessonPos,
        index: ci,
        heading: concept.heading,
      });
    });
  });
  function resolveQuizTag(tag, lessonPos) {
    var best = null;
    conceptNodes.forEach(function (node) {
      if (node.heading === tag && node.lessonPos <= lessonPos) {
        if (!best || node.lessonPos > best.lessonPos || (node.lessonPos === best.lessonPos && node.index > best.index)) {
          best = node;
        }
      }
    });
    return best;
  }

  // Seeded names land on the step that seeds them and the concept that
  // teaches them fully, so the timeline can show seed vs full in place.
  var seedsAtStep = {};
  var fullAtStep = {};
  nameSeedsOf(graph).forEach(function (seedEntry) {
    if (!seedEntry || typeof seedEntry.name !== "string") return;
    if (seedEntry.seededAt) (seedsAtStep[seedEntry.seededAt] = seedsAtStep[seedEntry.seededAt] || []).push(seedSummaryEntry(seedEntry));
    if (seedEntry.fullTeaching) (fullAtStep[seedEntry.fullTeaching] = fullAtStep[seedEntry.fullTeaching] || []).push(seedSummaryEntry(seedEntry));
  });

  lessons.forEach(function (lesson, lessonPos) {
    var entry = teachingEntry(graph, lesson.id);
    var stepIndex = 0;
    function push(step) {
      step.lessonId = lesson.id;
      step.lessonPos = lessonPos;
      step.stepIndex = stepIndex;
      stepIndex += 1;
      step.order = steps.length;
      if (step.present === undefined) step.present = true;
      step.refs = step.refs || [];
      step.meta = step.meta || {};
      if (seedsAtStep[step.id]) step.meta.seeds = seedsAtStep[step.id];
      if (fullAtStep[step.id]) step.meta.fullTeaching = fullAtStep[step.id];
      steps.push(step);
      return step;
    }

    var mystery = mysteries[lesson.id] || mysteries[String(lesson.id)] || null;
    var mysteryMeta = entry.mystery || null;
    var mysteryRefs = [];
    if (mysteryMeta) {
      mysteryRefs = mysteryRefs.concat(refList("resolvedBy", mysteryMeta.resolvedBy, mysteryMeta.source));
      (mysteryMeta.usesNames || []).forEach(function (item) {
        mysteryRefs.push({ kind: "uses-name", to: item.taughtBy || null, names: [item.name], source: mysteryMeta.source || "explicit" });
      });
    }
    push({
      id: "L" + lesson.id + ":mystery",
      type: "mystery",
      title: mystery ? mystery.q : "Mystery (missing)",
      present: Boolean(mystery),
      refs: mysteryRefs,
      meta: { hasMetadata: Boolean(mysteryMeta), note: mysteryMeta ? mysteryMeta.note || null : null },
    });

    var sugarMeta = entry.sugarPreview || null;
    push({
      id: "L" + lesson.id + ":sugar",
      type: "sugar",
      title: lesson.sugarPreview ? "Sugar first: how you'll use it" : "Sugar first (missing)",
      present: Boolean(lesson.sugarPreview),
      refs: sugarMeta ? refList("previews", sugarMeta.previews, sugarMeta.source) : [],
      meta: { hasMetadata: Boolean(sugarMeta), note: sugarMeta ? sugarMeta.note || null : null },
    });

    var lessonConceptIds = [];
    (lesson.concepts || []).forEach(function (concept, ci) {
      var id = concept.originId || conceptId(lesson.id, ci);
      lessonConceptIds.push(id);
      var usesRefs = ((graph && graph.edges) || [])
        .filter(function (edge) { return edge.from === id; })
        .map(function (edge) {
          return { kind: "uses", to: edge.to || null, names: (edge.names || []).slice(), source: edge.source || "explicit" };
        });
      var nodeEntry = graph && graph.nodes ? graph.nodes[id] : null;
      push({
        id: id,
        type: "concept",
        title: concept.heading,
        conceptId: id,
        conceptIndex: ci,
        refs: usesRefs,
        meta: { newNames: nodeEntry ? cloneJson(nodeEntry.newNames || []) : null },
      });
      if (concept.check) {
        push({
          id: id + ":quick-check",
          type: "quick-check",
          title: concept.check.q || "Quick check",
          conceptId: id,
          conceptIndex: ci,
          refs: [{ kind: "tests", to: id, source: "inferred" }],
          meta: { attachedTo: id },
        });
      }
    });

    var exerciseMeta = entry.exercise || null;
    var solutions = Array.isArray(lesson.solutions) ? lesson.solutions : [];
    push({
      id: "L" + lesson.id + ":exercise",
      type: "exercise",
      title: lesson.exerciseTask
        ? String(lesson.exerciseTask)
        : lesson.exercise
          ? String(lesson.exercise).split(". ")[0]
          : "Exercise (missing)",
      present: Boolean(lesson.exerciseTask || lesson.exercise),
      refs: exerciseMeta ? refList("practises", exerciseMeta.practises, exerciseMeta.source) : [],
      meta: {
        hasMetadata: Boolean(exerciseMeta),
        note: exerciseMeta ? exerciseMeta.note || null : null,
        hasStarter: Boolean(lesson.starter),
        hasTask: Boolean(lesson.exerciseTask),
        constraintCount: Array.isArray(lesson.exerciseConstraints) ? lesson.exerciseConstraints.length : 0,
        hasDoneWhen: Boolean(lesson.exerciseDoneWhen || lesson.exerciseDone),
        solutionCount: solutions.length,
        solutionTitles: solutions.map(function (s) { return s.title; }),
        hasChecker: Boolean(checkerIds[lesson.id]),
      },
    });

    var checklist = Array.isArray(lesson.checklist) ? lesson.checklist : [];
    push({
      id: "L" + lesson.id + ":rules",
      type: "rules",
      title: "Rules to remember" + (lesson.realTalk ? " plus Real talk" : ""),
      present: checklist.length > 0 || Boolean(lesson.realTalk),
      refs: [],
      meta: { checklistCount: checklist.length, hasRealTalk: Boolean(lesson.realTalk) },
    });

    (lesson.quiz || []).forEach(function (item, qi) {
      var target = resolveQuizTag(item.tests, lessonPos);
      push({
        id: "L" + lesson.id + ":quiz:" + qi,
        type: "quiz",
        title: item.q || "Final Check question " + (qi + 1),
        quizIndex: qi,
        refs: [{ kind: "tests", to: target ? target.id : null, names: [item.tests], source: "explicit" }],
        meta: { tag: item.tests },
      });
    });

    push({
      id: "L" + lesson.id + ":model",
      type: "model",
      title: lesson.notePrompt ? "My note: " + lesson.notePrompt : "My note: say it in your own words",
      present: lesson.hasModel !== false,
      refs: refList("recalls", lessonConceptIds, "inferred"),
      meta: {
        conceptCount: lessonConceptIds.length,
        notePrompt: lesson.notePrompt || lesson.modelPrompt || null,
        noteTerms: Array.isArray(lesson.noteTerms || lesson.keyTerms) ? (lesson.noteTerms || lesson.keyTerms).slice() : [],
      },
    });
  });
  return steps;
}

// Mystery payoff per lesson: the concept position at which every recorded
// resolver has been met. payoff is a 1-based concept number, or null when
// unresolved or when a resolver now lives in another lesson. A resolver
// that moved is not one case but three, and they mean different things:
// movedEarlier (taught before the mystery is even posed, so the recorded
// payoff is stale and the mystery is spoiled), movedLater (the payoff is
// gone, the learner waits past the lesson) and broken (the id matches no
// concept). `moved` stays as the umbrella flag for existing consumers.
export function mysteryPayoffs(lessons, graph) {
  var conceptPos = {};
  lessons.forEach(function (lesson, lessonPos) {
    (lesson.concepts || []).forEach(function (concept, ci) {
      conceptPos[concept.originId || conceptId(lesson.id, ci)] = { lessonId: lesson.id, lessonPos: lessonPos, index: ci };
    });
  });
  return lessons.map(function (lesson, lessonPos) {
    var entry = teachingEntry(graph, lesson.id);
    var meta = entry.mystery || null;
    var resolvedBy = meta ? meta.resolvedBy || [] : [];
    var positions = resolvedBy.map(function (id) { return conceptPos[id] || null; });
    var broken = positions.some(function (p) { return !p; });
    var movedEarlier = positions.some(function (p) { return p && p.lessonPos < lessonPos; });
    var movedLater = positions.some(function (p) { return p && p.lessonPos > lessonPos; });
    var moved = broken || movedEarlier || movedLater;
    var payoff = null;
    if (resolvedBy.length > 0 && !moved) {
      payoff = Math.max.apply(null, positions.map(function (p) { return p.index; })) + 1;
    }
    return {
      lessonId: lesson.id,
      resolvedBy: resolvedBy.slice(),
      payoff: payoff,
      moved: moved,
      movedEarlier: movedEarlier,
      movedLater: movedLater,
      broken: broken,
      hasMetadata: Boolean(meta),
      late: payoff !== null && payoff > 3,
      unresolved: resolvedBy.length === 0,
    };
  });
}

// All studio checks in one place: the v1 concept checks (forward refs,
// orphan names, broken edges, cycles, quiz tags), seeded-name checks
// (recorded use before seed, broken/missing/moved full teaching,
// content gaps; recorded allowed seed use lands in `infos`, not
// `problems`), plus
// teaching-structure checks over the timeline. Problems carry severity:
// "error" is a broken record or reference (broken seed, broken edge,
// seed/edge disagreement, quiz tag, unresolvable teaching reference)
// and blocks CLI validate/merge; "warn" is curriculum discipline
// feedback (forward refs, recorded use before a seed, content gaps,
// late payoff, untaught practise) and never blocks. Problems also carry kind,
// lessonId, nodeId (the timeline step to blame, when one exists) and a
// plain reason. `nameSeeds` in the result is the resolved seed vs full
// teaching summary for display.
export function teachingChecks(lessons, graph, options) {
  var opts = options || {};
  var steps = flattenTeaching(lessons, {
    mysteries: opts.mysteries,
    graph: graph,
    exerciseCheckLessonIds: opts.exerciseCheckLessonIds,
  });
  var problems = [];
  // Allowed seed use is information, not a warning: it lives in `infos`
  // so problem counts, warning badges and the CLI warning total stay
  // honest. Infos carry the same shape as problems, severity "info".
  var infos = [];
  function add(kind, severity, lessonId, nodeId, reason, extra) {
    var problem = { kind: kind, severity: severity, lessonId: lessonId, nodeId: nodeId, reason: reason };
    if (extra) Object.keys(extra).forEach(function (k) { problem[k] = extra[k]; });
    problems.push(problem);
  }
  function addInfo(kind, lessonId, nodeId, reason, extra) {
    var info = { kind: kind, severity: "info", lessonId: lessonId, nodeId: nodeId, reason: reason };
    if (extra) Object.keys(extra).forEach(function (k) { info[k] = extra[k]; });
    infos.push(info);
  }

  // Concept order keyed by origin id, for the v1 edge checks.
  var flat = [];
  var conceptStep = {};
  steps.forEach(function (step) {
    if (step.type === "concept") {
      flat.push({ id: step.id, lessonId: step.lessonId, lessonPos: step.lessonPos, index: step.conceptIndex, order: flat.length, heading: step.title });
      conceptStep[step.id] = step;
    }
  });
  var stepById = {};
  steps.forEach(function (step) { stepById[step.id] = step; });

  // --- Seeded names -------------------------------------------------------
  // Resolve each seed against the current timeline first: a seed whose
  // seededAt or fullTeaching no longer exists, or whose full teaching
  // has moved to at/before the seed, is a warning in its own right, and
  // recorded uses of that name cannot be classified until it is fixed.
  var seeds = nameSeedsOf(graph);
  function stepLabel(step) {
    if (!step) return "nowhere";
    if (step.type === "concept") return "L" + step.lessonId + " C" + (step.conceptIndex + 1) + " (" + step.title + ")";
    return "L" + step.lessonId + " " + step.type;
  }
  var seedState = {}; // name -> { entry, seedStep, fullStep, ok, recordedSeedUses, recordedBeforeSeedUses }
  var seenSeedNames = {};
  seeds.forEach(function (seedEntry) {
    var entry = seedEntry || {};
    var name = typeof entry.name === "string" ? entry.name : "";
    var seedStep = entry.seededAt ? stepById[entry.seededAt] || null : null;
    var fullStep = entry.fullTeaching ? stepById[entry.fullTeaching] || null : null;
    var state = { entry: entry, seedStep: seedStep, fullStep: fullStep, ok: true, recordedSeedUses: 0, recordedBeforeSeedUses: 0 };
    if (name) seedState[name] = state;
    // A structurally broken seed record (no name/meaning/seed point, an
    // unresolvable or missing full teaching, a duplicate) is an error:
    // the graph data itself is wrong, so validate/merge refuse it. The
    // one exception is seed-full-moved, an order problem a rearrangement
    // created, which stays a curriculum warning.
    function seedWarn(kind, reason) {
      state.ok = false;
      add(
        kind,
        kind === "seed-full-moved" ? "warn" : "error",
        seedStep ? seedStep.lessonId : fullStep ? fullStep.lessonId : null,
        seedStep ? seedStep.id : null,
        reason,
        { name: name || null }
      );
    }
    if (!name) {
      seedWarn("seed-broken", "A nameSeeds entry has no name, so no recorded use can match it.");
      return;
    }
    if (seenSeedNames[name]) {
      seedWarn("seed-duplicate", name + " has more than one nameSeeds entry; keep one seed and one full teaching per name.");
    }
    seenSeedNames[name] = true;
    if (entry.seedKind && entry.seedKind !== "seed" && entry.seedKind !== "named-only") {
      seedWarn("seed-broken", name + " seedKind \"" + entry.seedKind + "\" is neither \"seed\" nor \"named-only\".");
    }
    if (!entry.meaning) {
      seedWarn("seed-meaning-missing", name + " is seeded with no recorded meaning, so the seed gives the learner nothing to use.");
    }
    if (!entry.seededAt) {
      seedWarn("seed-broken", name + " has no seededAt, so there is no point from which its use is allowed.");
    } else if (!seedStep) {
      seedWarn("seed-broken", name + " seededAt " + entry.seededAt + " matches no current concept or teaching step.");
    }
    if (!entry.fullTeaching) {
      seedWarn("seed-full-missing", name + " is seeded at " + stepLabel(seedStep) + " but records no fullTeaching concept, so the seed never lands.");
    } else if (!fullStep) {
      seedWarn("seed-full-broken", name + " fullTeaching " + entry.fullTeaching + " matches no current concept, so the seed at " + stepLabel(seedStep) + " never lands.");
    } else if (seedStep && fullStep.order <= seedStep.order) {
      seedWarn(
        "seed-full-moved",
        name + " full teaching at " + stepLabel(fullStep) + " now sits at or before its seed at " + stepLabel(seedStep) +
          ", so the seed is stale: move the seed earlier, move the full teaching back, or drop the seed."
      );
    }
    if (entry.contentGap) {
      // The gap is a property of the content, not of the seed record, so
      // it warns (curriculum, never blocking) without marking the seed
      // itself unclassifiable.
      add(
        "seed-content-gap",
        "warn",
        seedStep ? seedStep.lessonId : null,
        seedStep ? seedStep.id : null,
        name + " seed content gap: " + entry.contentGap,
        { name: name }
      );
    }
  });

  // Classify one recorded use of a seeded name by where the user sits
  // relative to the seed and the full teaching.
  function classifySeedUse(seedEntry, userStep, useName) {
    var state = seedState[seedEntry.name];
    if (!state || !state.seedStep || !state.fullStep) return; // structural warning already covers it
    var entry = state.entry;
    var kindLabel = entry.seedKind === "named-only" ? "named-only seed" : "seed";
    if (userStep.order < state.seedStep.order) {
      state.recordedBeforeSeedUses += 1;
      add(
        "use-before-seed",
        "warn",
        userStep.lessonId,
        userStep.id,
        stepLabel(userStep) + " has a recorded use of " + useName + " before its " + kindLabel + " at " + stepLabel(state.seedStep) +
          " (full teaching " + stepLabel(state.fullStep) + "). Seed it earlier or remove the early use.",
        { name: entry.name, seededAt: entry.seededAt, fullTeaching: entry.fullTeaching }
      );
    } else if (userStep.order < state.fullStep.order) {
      state.recordedSeedUses += 1;
      addInfo(
        "seed-use",
        userStep.lessonId,
        userStep.id,
        stepLabel(userStep) + " has a recorded use of " + useName + " on its " + kindLabel + " from " + stepLabel(state.seedStep) +
          ": " + (entry.meaning || "no meaning recorded") + " Full teaching " + stepLabel(state.fullStep) + ".",
        { name: entry.name, seededAt: entry.seededAt, fullTeaching: entry.fullTeaching }
      );
    }
    // At/after the full teaching the use is ordinary and needs no note.
  }

  // Concept uses edges: seeded names are classified by the seed model,
  // every other name keeps the v1 forward-ref / orphan / broken checks.
  var plainEdges = [];
  var seenSeedUses = {};
  ((graph && graph.edges) || []).forEach(function (edge) {
    var names = edge.names || [];
    var plainNames = [];
    names.forEach(function (useName) {
      var seedEntry = seedForName(seeds, useName);
      if (!seedEntry) {
        plainNames.push(useName);
        return;
      }
      var sig = edge.from + "|" + useName;
      if (seenSeedUses[sig]) return;
      seenSeedUses[sig] = true;
      var user = conceptStep[edge.from] || null;
      if (!user) {
        add("broken-edge", "error", null, null, "Edge starts at unknown concept " + edge.from, { edge: edge });
        return;
      }
      if (edge.to === null || edge.to === undefined) {
        add(
          "seed-full-mismatch",
          "error",
          user.lessonId,
          user.id,
          stepLabel(user) + " uses " + useName + " on an edge with no teacher, but its seed records full teaching at " +
            (seedEntry.fullTeaching || "nowhere") + ". Point the edge at the full teaching.",
          { name: seedEntry.name, edge: edge }
        );
      } else if (edge.to !== seedEntry.fullTeaching) {
        if (!conceptStep[edge.to]) {
          add("broken-edge", "error", user.lessonId, user.id, "Edge points at unknown concept " + edge.to, { edge: edge });
        } else {
          add(
            "seed-full-mismatch",
            "error",
            user.lessonId,
            user.id,
            stepLabel(user) + " uses " + useName + " with teacher " + edge.to + ", but its seed records full teaching at " +
              (seedEntry.fullTeaching || "nowhere") + ". The edge and the seed disagree about where the name lands.",
            { name: seedEntry.name, edge: edge }
          );
        }
      }
      classifySeedUse(seedEntry, user, useName);
    });
    if (plainNames.length > 0 || names.length === 0) {
      var copy = cloneJson(edge);
      copy.names = plainNames;
      plainEdges.push(copy);
    }
  });
  edgeErrors(plainEdges, flat).forEach(function (p) {
    add(
      p.kind,
      p.kind === "broken-edge" ? "error" : "warn",
      p.user ? p.user.lessonId : null,
      p.user ? p.user.id : null,
      p.reason,
      { edge: p.edge }
    );
  });
  findCycles((graph && graph.edges) || []).forEach(function (cycle) {
    add("cycle", "warn", null, cycle[0] || null, "Uses cycle: " + cycle.join(" -> "), { cycle: cycle });
  });
  quizTagErrors(lessons).forEach(function (e) {
    add("quiz-tag", "error", e.lessonId, "L" + e.lessonId + ":quiz:" + e.quizIndex, e.reason, { tag: e.tag });
  });

  // Stale graph entries: ids no current concept owns. Migration preserves
  // them on purpose; the check is where they get noticed.
  var stale = [];
  Object.keys((graph && graph.nodes) || {}).forEach(function (id) { if (!conceptStep[id]) stale.push(id); });
  Object.keys((graph && graph.overrides) || {}).forEach(function (id) {
    if (!conceptStep[id] && stale.indexOf(id) === -1) stale.push(id);
  });
  stale.forEach(function (id) {
    add("stale-graph-entry", "warn", null, null, "Graph entry " + id + " matches no current concept. It is preserved until a merge drops it.");
  });

  var payoffs = mysteryPayoffs(lessons, graph);
  var payoffByLesson = {};
  payoffs.forEach(function (p) { payoffByLesson[p.lessonId] = p; });

  steps.forEach(function (step) {
    var lessonLabel = "Lesson " + step.lessonId;
    if (step.type === "mystery") {
      var payoff = payoffByLesson[step.lessonId];
      if (!step.present) {
        add("mystery-missing", "warn", step.lessonId, step.id, lessonLabel + " has no mystery prediction.");
      } else if (!step.meta.hasMetadata) {
        add("mystery-unresolved", "warn", step.lessonId, step.id, lessonLabel + " mystery has no recorded resolution in the graph.");
      } else if (payoff.unresolved) {
        add("mystery-unresolved", "warn", step.lessonId, step.id, lessonLabel + " mystery is recorded as never fully resolved by its concepts.");
      } else if (payoff.moved) {
        var movedReason = payoff.broken
          ? lessonLabel + " mystery resolver concept id matches no current concept, so the recorded payoff is broken."
          : payoff.movedEarlier && payoff.movedLater
            ? lessonLabel + " mystery resolver concepts now sit in both earlier and later lessons, so there is no payoff inside this lesson."
            : payoff.movedEarlier
              ? lessonLabel + " mystery resolver concept now sits in an earlier lesson, so it is resolved before the mystery is posed and the recorded payoff is stale."
              : lessonLabel + " mystery resolver concept now sits in a later lesson, so the payoff is gone.";
        // An unresolvable resolver id is a broken reference (error); a
        // resolver that merely moved lessons is curriculum order (warn).
        add("mystery-resolution-moved", payoff.broken ? "error" : "warn", step.lessonId, step.id, movedReason);
      } else if (payoff.late) {
        add("mystery-late-payoff", "warn", step.lessonId, step.id, lessonLabel + " mystery pays off at Concept " + payoff.payoff + ", after Concept 3.");
      }
      // Names spent in the mystery whose teacher arrives after the payoff
      // (or never): even at the payoff the learner cannot derive them.
      var payoffStep = null;
      if (payoff && payoff.payoff !== null) {
        payoff.resolvedBy.forEach(function (id) {
          var candidate = conceptStep[id];
          if (candidate && (!payoffStep || candidate.order > payoffStep.order)) payoffStep = candidate;
        });
      }
      step.refs.forEach(function (ref) {
        if (ref.kind !== "uses-name") return;
        var name = (ref.names || [])[0] || "a name";
        // A seeded name spent in the mystery is read against its seed,
        // not against the payoff: at/after the seed it is a recorded
        // allowed seed use, before the seed it is a forward warning.
        var mysterySeed = seedForName(seeds, name);
        if (mysterySeed) {
          classifySeedUse(mysterySeed, step, name);
          return;
        }
        if (!ref.to || !conceptStep[ref.to]) {
          // taughtBy: null is a recorded orphan name (warn); a taughtBy id
          // that resolves to nothing is a broken reference (error).
          add("mystery-untaught-name", ref.to ? "error" : "warn", step.lessonId, step.id, lessonLabel + " mystery uses " + name + ", which no concept teaches.");
        } else if (payoffStep && conceptStep[ref.to].order > payoffStep.order) {
          add("mystery-untaught-name", "warn", step.lessonId, step.id, lessonLabel + " mystery uses " + name + ", taught at " + ref.to + " after the Concept " + payoff.payoff + " payoff.");
        } else if (!payoffStep && conceptStep[ref.to].lessonPos > step.lessonPos) {
          add("mystery-untaught-name", "warn", step.lessonId, step.id, lessonLabel + " mystery uses " + name + ", taught in a later lesson (" + ref.to + ").");
        }
      });
    }
    if (step.type === "sugar") {
      if (!step.present) {
        add("sugar-missing", "warn", step.lessonId, step.id, lessonLabel + " has no Sugar first preview.");
      } else if (!step.meta.hasMetadata || step.refs.length === 0) {
        add("sugar-no-previews", "warn", step.lessonId, step.id, lessonLabel + " Sugar first preview records no concept it previews.");
      }
      step.refs.forEach(function (ref) {
        var target = conceptStep[ref.to];
        if (!target) {
          add("sugar-preview-broken", "error", step.lessonId, step.id, lessonLabel + " Sugar first previews unknown concept " + ref.to + ".");
        } else if (target.lessonPos > step.lessonPos) {
          add("sugar-preview-forward", "warn", step.lessonId, step.id, lessonLabel + " Sugar first previews " + ref.to + ", which now sits in a later lesson.");
        } else if (target.lessonPos < step.lessonPos) {
          add("sugar-preview-stale", "warn", step.lessonId, step.id, lessonLabel + " Sugar first previews " + ref.to + ", which now sits in an earlier lesson, so the preview target is stale: it was already taught before this lesson.");
        }
      });
    }
    if (step.type === "exercise") {
      if (!step.present) {
        add("exercise-missing", "warn", step.lessonId, step.id, lessonLabel + " has no exercise task or exercise text.");
      } else {
        if (!step.meta.hasMetadata || step.refs.length === 0) {
          add("exercise-no-practises", "warn", step.lessonId, step.id, lessonLabel + " exercise records no concept it practises.");
        }
        if (!step.meta.hasChecker) {
          add("exercise-checker-missing", "warn", step.lessonId, step.id, lessonLabel + " exercise has no answer checker harness.");
        }
        if (step.meta.solutionCount === 0) {
          add("exercise-solutions-missing", "warn", step.lessonId, step.id, lessonLabel + " exercise has no worked solution.");
        }
      }
      step.refs.forEach(function (ref) {
        var target = conceptStep[ref.to];
        if (!target) {
          add("exercise-practises-broken", "error", step.lessonId, step.id, lessonLabel + " exercise practises unknown concept " + ref.to + ".");
        } else if (target.order > step.order) {
          add("exercise-untaught", "warn", step.lessonId, step.id, lessonLabel + " exercise practises " + ref.to + " (" + target.title + ") before it is taught.");
        }
      });
    }
    if (step.type === "rules" && !step.present) {
      add("rules-missing", "warn", step.lessonId, step.id, lessonLabel + " has no Rules checklist or Real talk.");
    }
    if (step.type === "model" && !step.present) {
      add("model-missing", "warn", step.lessonId, step.id, lessonLabel + " has no My note step.");
    }
  });

  // Whole-step holes that emit no step of their own: a lesson with no
  // Final Check items (quiz: []) or no concepts at all. Without these the
  // coverage row showed a quiet 0Q / 0C and nothing warned.
  lessons.forEach(function (lesson) {
    if ((lesson.concepts || []).length === 0) {
      add("concepts-missing", "warn", lesson.id, null, "Lesson " + lesson.id + " has no concepts.");
    }
    if ((lesson.quiz || []).length === 0) {
      add("quiz-missing", "warn", lesson.id, null, "Lesson " + lesson.id + " has no Final Check items (quiz is empty).");
    }
  });


  // --- Code-name audit ----------------------------------------------------
  // Scan the learner-facing code itself for catalogued built-in/API names
  // and compare the first spend against recorded teaching (graph newNames,
  // uses edges, nameSeeds, mystery usesNames). This catches the class of
  // gap the recorded checks cannot see: a built-in property spent in code
  // that no concept ever introduced (joinArguments.length before function
  // objects were said to carry a built-in length). Sugar first and the
  // mystery deliberately spend names early: when the recorded previews /
  // resolvers cover the teacher, that spend is info, not a warning. An
  // untaught or early spend anywhere else is a curriculum warning.
  var codeCatalog = opts.codeNameCatalog || CODE_NAME_CATALOG;
  var codeNameSummary = { scannedFields: 0, scannedUses: 0, warnings: 0, previews: 0, baseline: [] };
  var catalogSeen = {};
  codeCatalog.forEach(function (entry) {
    if (!entry || typeof entry.name !== "string" || !entry.name || catalogSeen[entry.name]) {
      add("code-name-catalog-broken", "error", null, null,
        "Code-name catalog entry " + JSON.stringify(entry && entry.name) + " is missing a name or duplicates an earlier entry.");
      return;
    }
    catalogSeen[entry.name] = true;
    if (entry.baseline) codeNameSummary.baseline.push(entry.name);
    if (!entry || typeof entry.name !== "string" ||
        ["global", "path", "member", "function-member", "array-member", "string-member", "arguments-member"].indexOf(entry.kind) === -1 ||
        (entry.kind.indexOf("member") !== -1 && typeof entry.property !== "string") ||
        (entry.aliases !== undefined && (!Array.isArray(entry.aliases) || entry.aliases.some(function (a) { return typeof a !== "string" || !a; })))) {
      add("code-name-catalog-broken", "error", null, null,
        "Code-name catalog entry " + entry.name + " has an invalid kind, missing property, or non-array aliases.");
    }
    if (entry.taughtAt && !stepById[entry.taughtAt]) {
      add("code-name-catalog-broken", "error", null, null,
        "Code-name catalog entry " + entry.name + " taughtAt " + entry.taughtAt + " matches no current concept or teaching step.");
    }
  });
  // Recorded teaching point per catalog name: earliest step whose graph
  // record names it (newNames on a concept, an edge teacher, a seed).
  function aliasMatches(entry, recorded) {
    if (typeof recorded !== "string") return false;
    var aliases = entry.aliases || [entry.name];
    for (var i = 0; i < aliases.length; i += 1) {
      var alias = aliases[i];
      if (recorded === alias) return true;
      // A parenthetical qualifier still records the name, unless it says
      // the opposite: "splice (named, not taught)" and "indexOf
      // (hand-written)" are not teaching records. A plain space qualifier
      // ("call stack") is a different name, not a use of "call".
      if (recorded.indexOf(alias + " (") === 0 && !/not[- ]taught|hand[- ]written|pointer|named/i.test(recorded)) return true;
    }
    return false;
  }
  var taughtAtStep = {}; // catalog name -> step
  function recordTeaching(entry, step) {
    if (!step) return;
    if (!taughtAtStep[entry.name] || step.order < taughtAtStep[entry.name].order) taughtAtStep[entry.name] = step;
  }
  codeCatalog.forEach(function (entry) {
    if (!entry || !entry.name) return;
    if (entry.taughtAt) recordTeaching(entry, stepById[entry.taughtAt]);
    Object.keys((graph && graph.nodes) || {}).forEach(function (id) {
      ((graph.nodes[id] || {}).newNames || []).forEach(function (item) {
        if (aliasMatches(entry, item && item.name)) recordTeaching(entry, conceptStep[id]);
      });
    });
    ((graph && graph.edges) || []).forEach(function (edge) {
      (edge.names || []).forEach(function (recorded) {
        if (aliasMatches(entry, recorded)) recordTeaching(entry, conceptStep[edge.to]);
      });
    });
    seeds.forEach(function (seedEntry) {
      if (seedEntry && aliasMatches(entry, seedEntry.name)) recordTeaching(entry, stepById[seedEntry.fullTeaching]);
    });
    lessons.forEach(function (lesson) {
      var entryMeta = teachingEntry(graph, lesson.id);
      ((entryMeta.mystery || {}).usesNames || []).forEach(function (item) {
        if (aliasMatches(entry, item.name)) recordTeaching(entry, conceptStep[item.taughtBy]);
      });
    });
  });
  function seedForCatalog(entry) {
    for (var i = 0; i < seeds.length; i += 1) {
      if (seeds[i] && aliasMatches(entry, seeds[i].name)) return seeds[i];
    }
    return null;
  }
  // Code fields in learner order, tied to their timeline step.
  var codeFields = [];
  lessons.forEach(function (lesson) {
    var mystery = (opts.mysteries || {})[lesson.id] || (opts.mysteries || {})[String(lesson.id)] || null;
    if (mystery && mystery.code) codeFields.push({ stepId: "L" + lesson.id + ":mystery", field: "mystery code", code: mystery.code });
    if (lesson.sugarPreview && lesson.sugarPreview.code) {
      codeFields.push({ stepId: "L" + lesson.id + ":sugar", field: "sugarPreview code", code: lesson.sugarPreview.code });
    }
    (lesson.concepts || []).forEach(function (concept, ci) {
      var id = concept.originId || conceptId(lesson.id, ci);
      if (concept.codeSugar) codeFields.push({ stepId: id, field: "codeSugar", code: concept.codeSugar });
      if (concept.code) codeFields.push({ stepId: id, field: "code", code: concept.code });
    });
    if (lesson.starter) codeFields.push({ stepId: "L" + lesson.id + ":exercise", field: "exercise starter", code: lesson.starter });
    (lesson.solutions || []).forEach(function (solution, si) {
      if (solution && solution.code) {
        codeFields.push({ stepId: "L" + lesson.id + ":exercise", field: "solution " + (si + 1) + " code", code: solution.code });
      }
    });
    (lesson.quiz || []).forEach(function (item, qi) {
      if (item && item.code) codeFields.push({ stepId: "L" + lesson.id + ":quiz:" + qi, field: "quiz code", code: item.code });
    });
  });
  var codeNameWarned = {};
  var codeNamePreviewed = {};
  codeFields.forEach(function (field) {
    var step = stepById[field.stepId];
    if (!step) return;
    codeNameSummary.scannedFields += 1;
    var uses = scanCodeNames(field.code, codeCatalog);
    codeNameSummary.scannedUses += uses.length;
    uses.forEach(function (use) {
      var entry = catalogEntry(codeCatalog, use.name);
      if (!entry || entry.baseline) return;
      var teacher = taughtAtStep[use.name] || null;
      var seedEntry = seedForCatalog(entry);
      var seedStep = seedEntry ? stepById[seedEntry.seededAt] : null;
      if (teacher && teacher.order <= step.order) return;
      if (seedStep && seedStep.order <= step.order && (!teacher || step.order < teacher.order)) {
        if (!codeNamePreviewed[use.name]) {
          codeNamePreviewed[use.name] = true;
          codeNameSummary.previews += 1;
          addInfo("code-name-seed-use", step.lessonId, step.id,
            stepLabel(step) + " " + field.field + " line " + use.line + " spends " + use.text + " (" + use.name +
            ") on its recorded seed from " + stepLabel(seedStep) + ".",
            { name: use.name, field: field.field, line: use.line });
        }
        return;
      }
      // Deliberate early spends: the mystery poses the name its resolvers
      // teach, Sugar first previews the spelling its concepts take apart.
      var deliberate = false;
      if (teacher && step.type === "mystery") {
        var payoff = payoffByLesson[step.lessonId];
        var payoffStep = null;
        if (payoff) payoff.resolvedBy.forEach(function (id) {
          var candidate = conceptStep[id];
          if (candidate && (!payoffStep || candidate.order > payoffStep.order)) payoffStep = candidate;
        });
        deliberate = Boolean(payoffStep && teacher.order <= payoffStep.order);
      }
      if (teacher && step.type === "sugar") {
        deliberate = step.refs.some(function (ref) { return ref.kind === "previews" && ref.to === teacher.id; });
      }
      if (deliberate) {
        if (!codeNamePreviewed[use.name]) {
          codeNamePreviewed[use.name] = true;
          codeNameSummary.previews += 1;
          addInfo("code-name-preview", step.lessonId, step.id,
            stepLabel(step) + " " + field.field + " line " + use.line + " spends " + use.text + " (" + use.name +
            ") ahead of its teaching at " + stepLabel(teacher) + ", covered by the recorded " +
            (step.type === "mystery" ? "mystery resolution" : "sugar previews") + ".",
            { name: use.name, field: field.field, line: use.line });
        }
        return;
      }
      if (codeNameWarned[use.name]) return;
      codeNameWarned[use.name] = true;
      codeNameSummary.warnings += 1;
      add(
        teacher ? "code-name-before-teaching" : "untaught-code-name",
        "warn",
        step.lessonId,
        step.id,
        stepLabel(step) + " " + field.field + " line " + use.line + " spends " + use.text + " (" + use.name + ")" +
          (teacher
            ? " before it is taught at " + stepLabel(teacher) + ". Teach or seed it before this spend, or move the spend."
            : ", which no concept records teaching. Introduce it where it is first spent, record the teaching, or remove the spend."),
        { name: use.name, field: field.field, line: use.line }
      );
    });
  });

  var coverage = lessons.map(function (lesson) {
    var mine = steps.filter(function (s) { return s.lessonId === lesson.id; });
    function has(type) {
      return mine.some(function (s) { return s.type === type && s.present; });
    }
    return {
      lessonId: lesson.id,
      mystery: has("mystery"),
      sugar: has("sugar"),
      concepts: mine.filter(function (s) { return s.type === "concept"; }).length,
      quickChecks: mine.filter(function (s) { return s.type === "quick-check"; }).length,
      exercise: has("exercise"),
      checker: mine.some(function (s) { return s.type === "exercise" && s.meta.hasChecker; }),
      solutions: mine.some(function (s) { return s.type === "exercise" && s.meta.solutionCount > 0; }),
      rules: has("rules"),
      quiz: mine.filter(function (s) { return s.type === "quiz"; }).length,
      model: has("model"),
      payoff: payoffByLesson[lesson.id] ? payoffByLesson[lesson.id].payoff : null,
    };
  });

  var nameSeedSummary = seeds.map(function (seedEntry) {
    var entry = seedEntry || {};
    var state = entry.name ? seedState[entry.name] : null;
    var summary = seedSummaryEntry(entry);
    summary.note = entry.note || null;
    summary.contentGap = entry.contentGap || null;
    summary.seededAtLabel = state && state.seedStep ? stepLabel(state.seedStep) : entry.seededAt || null;
    summary.fullTeachingLabel = state && state.fullStep ? stepLabel(state.fullStep) : entry.fullTeaching || null;
    summary.status = !state || !state.ok ? "broken" : entry.contentGap ? "content-gap" : "ok";
    // Recorded seed uses: concept edges and mystery usesNames. Code
    // spends are counted by the code-name audit, not here.
    summary.recordedSeedUses = state ? state.recordedSeedUses : 0;
    summary.recordedBeforeSeedUses = state ? state.recordedBeforeSeedUses : 0;
    return summary;
  });

  return { steps: steps, problems: problems, infos: infos, nameSeeds: nameSeedSummary, payoffs: payoffs, coverage: coverage, codeNames: codeNameSummary };
}

// The problems that block CLI validate/merge and count as blocking in
// the studio header: severity "error" only. Curriculum warnings and
// recorded allowed seed uses (infos) never block.
export function blockingProblems(teaching) {
  return ((teaching && teaching.problems) || []).filter(function (p) { return p.severity === "error"; });
}
