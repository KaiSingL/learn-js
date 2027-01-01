// Pure model for the Concept Studio: identity, verdicts, order checks.
// No React, no DOM, no Node APIs — shared by the studio page, the CLI and tests.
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
// newNames: array of { name, glossed } — a "core" name is a genuinely new
// idea the section teaches; a "glossed" name rides along with a one-line
// explanation and gets its real treatment later (or nowhere).

export var VERDICTS = {
  unmarked: { key: "unmarked", label: "Unmarked", color: "#64748b", hint: "No new-name list recorded yet." },
  ok: { key: "ok", label: "1 new idea", color: "#059669", hint: "Exactly one core new name — the clean shape." },
  consolidation: { key: "consolidation", label: "0 new — consolidation", color: "#0284c7", hint: "Pure combination of earlier concepts, by design." },
  heavy: { key: "heavy", label: "1 idea, heavy names", color: "#d97706", hint: "One core idea with glossed names riding along." },
  violation: { key: "violation", label: "2+ new ideas", color: "#e11d48", hint: "Multiple core new names in one section — split it." },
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
// current global order — a name used before its lesson.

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
          (edge.names || []).join(", ") + " used here but no concept teaches it — give it a homeland or fold it into this section's own list.",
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
// Quiz tags — mirrors tests/content.test.js exactly: a quiz item's `tests`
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
            "Lesson " + lesson.id + " quiz " + (q + 1) + " tests \"" + tag + "\" — not taught in this or an earlier lesson.",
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
// quiz items, and My model. flattenTeaching models that timeline as typed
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
  model: { key: "model", label: "My model", color: "#0f766e" },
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
    out.teaching = seed ? cloneJson(seed) : { lessons: {} };
  }
  out.teaching.lessons = out.teaching.lessons || {};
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
  return {
    graph: {
      version: GRAPH_VERSION,
      updatedAt: graph.updatedAt || null,
      nodes: nodes,
      overrides: overrides,
      edges: edges,
      teaching: { lessons: teachingLessons },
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

// Flatten lessons into the learner-order timeline of typed steps.
// options:
//   mysteries: { lessonId: mystery } from src/data/mysteries.js
//   graph: migrated graph (teaching refs, concept uses edges, newNames)
//   exerciseCheckLessonIds: array/Set of lesson ids with a checker harness
// Concepts may carry `originId` (the studio's rearranged view); without it
// the position id is the origin id. A step that the content does not have
// is still emitted with present: false, so coverage checks and the UI can
// show the hole instead of the step silently vanishing. My model is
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
      title: lesson.exercise ? String(lesson.exercise).split(". ")[0] : "Exercise (missing)",
      present: Boolean(lesson.exercise),
      refs: exerciseMeta ? refList("practises", exerciseMeta.practises, exerciseMeta.source) : [],
      meta: {
        hasMetadata: Boolean(exerciseMeta),
        note: exerciseMeta ? exerciseMeta.note || null : null,
        hasStarter: Boolean(lesson.starter),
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
      title: "My model: say it without the lesson's words",
      present: lesson.hasModel !== false,
      refs: refList("recalls", lessonConceptIds, "inferred"),
      meta: { conceptCount: lessonConceptIds.length },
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
// orphan names, broken edges, cycles, quiz tags) plus teaching-structure
// checks over the timeline. Problems carry severity ("error" blocks a
// merge, "warn" is discipline feedback), kind, lessonId, nodeId (the
// timeline step to blame, when one exists) and a plain reason.
export function teachingChecks(lessons, graph, options) {
  var opts = options || {};
  var steps = flattenTeaching(lessons, {
    mysteries: opts.mysteries,
    graph: graph,
    exerciseCheckLessonIds: opts.exerciseCheckLessonIds,
  });
  var problems = [];
  function add(kind, severity, lessonId, nodeId, reason, extra) {
    var problem = { kind: kind, severity: severity, lessonId: lessonId, nodeId: nodeId, reason: reason };
    if (extra) Object.keys(extra).forEach(function (k) { problem[k] = extra[k]; });
    problems.push(problem);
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

  edgeErrors((graph && graph.edges) || [], flat).forEach(function (p) {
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
        add("mystery-resolution-moved", "warn", step.lessonId, step.id, movedReason);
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
        if (!ref.to || !conceptStep[ref.to]) {
          add("mystery-untaught-name", "warn", step.lessonId, step.id, lessonLabel + " mystery uses " + name + ", which no concept teaches.");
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
          add("sugar-preview-broken", "warn", step.lessonId, step.id, lessonLabel + " Sugar first previews unknown concept " + ref.to + ".");
        } else if (target.lessonPos > step.lessonPos) {
          add("sugar-preview-forward", "warn", step.lessonId, step.id, lessonLabel + " Sugar first previews " + ref.to + ", which now sits in a later lesson.");
        } else if (target.lessonPos < step.lessonPos) {
          add("sugar-preview-stale", "warn", step.lessonId, step.id, lessonLabel + " Sugar first previews " + ref.to + ", which now sits in an earlier lesson, so the preview target is stale: it was already taught before this lesson.");
        }
      });
    }
    if (step.type === "exercise") {
      if (!step.present) {
        add("exercise-missing", "warn", step.lessonId, step.id, lessonLabel + " has no exercise.");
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
          add("exercise-practises-broken", "warn", step.lessonId, step.id, lessonLabel + " exercise practises unknown concept " + ref.to + ".");
        } else if (target.order > step.order) {
          add("exercise-untaught", "warn", step.lessonId, step.id, lessonLabel + " exercise practises " + ref.to + " (" + target.title + ") before it is taught.");
        }
      });
    }
    if (step.type === "rules" && !step.present) {
      add("rules-missing", "warn", step.lessonId, step.id, lessonLabel + " has no Rules checklist or Real talk.");
    }
    if (step.type === "model" && !step.present) {
      add("model-missing", "warn", step.lessonId, step.id, lessonLabel + " has no My model step.");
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

  return { steps: steps, problems: problems, payoffs: payoffs, coverage: coverage };
}
