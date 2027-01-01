// Seeded teaching-structure references for concept-graph.json v2.
//
// These are curated, not inferred by text search: mystery resolution and
// exercise practise cannot be derived reliably from headings alone, so a
// human-readable seed records them once and the graph file carries them
// from then on (merge remaps the concept ids when concepts move).
//
// Sources: mystery payoff positions from the 2027-01-01 lesson-order audit
// (Concept N in the audit is index N-1 here), sugar previews from each
// lesson's sugarPreview text/code, exercise practise from the exercise
// prompt, starter and checker. `usesNames` lists only the notable names a
// mystery spends before they are taught; it is not an exhaustive token
// list, so absence of a name here is not a claim the mystery is clean.
// The same goes for sugar `previews` and exercise `practises`: they record
// the notable concepts each step previews or practises, not every concept
// it touches, so a missing reference is not proof of no relationship.
//
// Concept ids are origin ids ("L{lesson}:{index}") at seed time.
//
// `nameSeeds` records names that are usable before their full teaching:
// seededAt is where the learner gets a working meaning (seedKind "seed")
// or only a named pointer ("named-only"), fullTeaching is the concept
// that teaches the name properly. Recorded uses before the seed warn,
// recorded uses on the seed are info, and a contentGap keeps the places
// where the content itself has not caught up visible as a warning.
// Seed-use counts everywhere count recorded uses only (concept `uses`
// edges and mystery `usesNames`), never a token scan of the lesson
// text: a use in an exercise, checklist, quiz or sugar preview that no
// edge records is not counted, so the counts are a floor, not a census.

function mystery(resolvedBy, usesNames, note) {
  return { resolvedBy: resolvedBy, usesNames: usesNames, source: "explicit", note: note };
}
function sugar(previews, note) {
  return { previews: previews, source: "explicit", note: note };
}
function exercise(practises, note) {
  return { practises: practises, source: "explicit", note: note };
}
function uses(name, taughtBy) {
  return { name: name, taughtBy: taughtBy };
}
function nameSeed(name, seededAt, seedKind, meaning, fullTeaching, note, contentGap) {
  var entry = {
    name: name,
    seededAt: seededAt,
    seedKind: seedKind,
    meaning: meaning,
    fullTeaching: fullTeaching,
    source: "explicit",
    note: note,
  };
  if (contentGap) entry.contentGap = contentGap;
  return entry;
}

export var TEACHING_SEED = {
  lessons: {
    "1": {
      mystery: mystery(["L1:9"], [uses("reference copy", "L1:9")], "Audit: payoff at Concept 10."),
      sugarPreview: sugar(["L1:8", "L1:9", "L1:11"], "let/const spelling, copy mechanism underneath."),
      exercise: exercise(["L1:6", "L1:7"], "isFalsy: undefined/null and NaN self-check."),
    },
    "2": {
      mystery: mystery(
        ["L2:3"],
        [uses("shared loop binding", "L2:3"), uses("setTimeout", "L10:1")],
        "Audit: payoff at Concept 4. setTimeout is spent long before lesson 10 teaches it."
      ),
      sugarPreview: sugar(["L2:3", "L2:5", "L2:6"], "const collection plus for (let i) per-callback binding."),
      exercise: exercise(["L2:2", "L2:3", "L2:4"], "Fix the loop bug with closure plus IIFE capture."),
    },
    "3": {
      mystery: mystery(["L3:3"], [uses("arguments", "L3:3")], "Audit: payoff at Concept 4."),
      sugarPreview: sugar(["L3:3", "L3:6"], "Arrow, rest and defaults replace arguments handling."),
      exercise: exercise(["L3:0", "L3:5"], "Counter state stored on the function object."),
    },
    "4": {
      mystery: mystery(["L4:0"], [uses("this (call site)", "L4:0")], "Audit: payoff at Concept 1."),
      sugarPreview: sugar(["L4:0", "L4:5", "L4:6"], "Arrow callback keeps the method this; self capture is the manual form."),
      exercise: exercise(["L3:3", "L4:2", "L4:3", "L4:4"], "myBind via apply and arguments, then borrow with call."),
    },
    "5": {
      mystery: mystery(
        ["L5:1"],
        [uses("new", "L5:0"), uses("prototype link", "L5:1")],
        "Audit: payoff at Concept 2."
      ),
      sugarPreview: sugar(["L5:0", "L5:1", "L5:2", "L5:5"], "class, extends and super spell the prototype links."),
      exercise: exercise(["L5:0", "L5:1", "L5:2"], "Cat on the prototype, Student inherits via Object.create."),
    },
    "6": {
      mystery: mystery(
        ["L6:2", "L6:3"],
        [uses("defineProperty flag defaults", "L6:2"), uses("writable: false", "L6:3")],
        "Audit: payoff at Concept 4; defaults land one concept earlier."
      ),
      sugarPreview: sugar(["L6:4", "L6:5"], "get/set syntax over accessor descriptors."),
      exercise: exercise(["L6:0", "L6:1", "L6:2"], "enumerable: true so Object.keys sees age."),
    },
    "7": {
      mystery: mystery(
        [],
        [uses("== coercion", "L7:1"), uses("ToPrimitive ([] to \"\")", "L7:3")],
        "Audit: never fully derived in concepts; the exact [] == ![] chain lives in the checklist."
      ),
      sugarPreview: sugar(["L7:0", "L7:1", "L7:5"], "Template literals and === without conversion."),
      exercise: exercise(["L7:1"], "classify strict versus loose equality."),
    },
    "8": {
      mystery: mystery(
        ["L8:6"],
        [uses("spread copy", "L8:6"), uses("reference copy", "L1:9")],
        "Audit: payoff at Concept 7; the spread thread sits after the array-methods thread."
      ),
      sugarPreview: sugar(["L8:1", "L8:2", "L8:3", "L8:5", "L8:6"], "map/filter/reduce/find/spread without hand loops."),
      exercise: exercise(["L8:0", "L8:1", "L8:2", "L8:3"], "Implement map, filter and reduce from loops."),
    },
    "9": {
      mystery: mystery(
        ["L9:1"],
        [uses("implicit global", "L1:2"), uses("\"use strict\"", "L9:1")],
        "Audit: payoff at Concept 2."
      ),
      sugarPreview: sugar(["L9:1", "L9:4"], "Modules are strict automatically."),
      exercise: exercise(["L9:0", "L9:1", "L9:2"], "Strict safeSet rejects accidental globals."),
    },
    "10": {
      mystery: mystery(["L10:1"], [uses("setTimeout queueing", "L10:1")], "Audit: payoff at Concept 2."),
      sugarPreview: sugar(["L10:1", "L10:2", "L10:4"], "for (let i) with setTimeout, one binding per index."),
      exercise: exercise(["L10:0", "L10:1", "L10:2", "L10:3"], "Predict order, then explain the shared loop binding."),
    },
    "11": {
      mystery: mystery(
        ["L11:1"],
        [uses("throw", "L11:0"), uses("catch receives the value", "L11:1")],
        "Audit: payoff at Concept 2."
      ),
      sugarPreview: sugar(["L11:1", "L11:4"], "Call, catch the specific error, report it; class extends Error."),
      exercise: exercise(["L11:0", "L11:1", "L11:3"], "DivideByZeroError thrown and caught."),
    },
    "12": {
      mystery: mystery(
        ["L12:5"],
        [uses("Promise", "L12:1"), uses("then reaction", "L12:1"), uses("microtask queue", "L12:5")],
        "Audit: payoff at Concept 6; chaining branch delays the timing answer."
      ),
      sugarPreview: sugar(["L12:1", "L12:2", "L12:3"], "then chains the next step, catch handles rejection."),
      exercise: exercise(
        ["L12:0", "L12:1", "L12:2", "L13:0", "L13:1"],
        "promisify plus chaining, then an async rewrite that lesson 13 has not taught yet."
      ),
    },
    "13": {
      mystery: mystery(
        ["L13:1"],
        [uses("async function", "L13:0"), uses("await", "L13:1")],
        "Audit: payoff at Concept 2."
      ),
      sugarPreview: sugar(["L13:0", "L13:1", "L13:2"], "async/await sequencing over then chains."),
      exercise: exercise(["L13:0", "L13:1", "L13:2", "L13:3"], "Rewrite the chain with awaits, rejection into catch."),
    },
    "14": {
      mystery: mystery(
        ["L14:2"],
        [uses("function* factory", "L14:2"), uses("yield", "L14:2")],
        "Audit: payoff at Concept 3."
      ),
      sugarPreview: sugar(["L14:2", "L14:3", "L14:7"], "Generator yields values, for...of consumes them."),
      exercise: exercise(["L14:0", "L14:1"], "Manual iterator: next method plus closure state."),
    },
    "15": {
      mystery: mystery(
        ["L15:3"],
        [uses("emitter storage", "L15:0"), uses("emit", "L15:1"), uses("once wrapper", "L15:3")],
        "Audit: payoff at Concept 4. The mystery also assumes an emitter already exists."
      ),
      sugarPreview: sugar(["L15:0", "L15:3", "L15:4", "L15:5"], "Imported EventEmitter with once, modules with export/import."),
      exercise: exercise(["L15:0", "L15:1", "L15:2", "L15:3"], "Extend EventEmitter with a self-removing once."),
    },
    "16": {
      mystery: mystery(
        ["L16:1"],
        [uses("spread copy", "L8:6"), uses("shallow copy", "L16:1")],
        "Audit: payoff at Concept 2."
      ),
      sugarPreview: sugar(["L16:1", "L16:3", "L16:5"], "Spread shallow copy, structuredClone deep copy."),
      exercise: exercise(["L6:1", "L16:1", "L16:3"], "deepCopy with Object.keys over every branch."),
    },
  },
  nameSeeds: [
    nameSeed(
      "===",
      "L1:6",
      "seed",
      "No conversion: same primitive value (except NaN, which is not equal to itself), or the same object reference.",
      "L7:1",
      "Lesson 1 Concept 7 (undefined/null) is the first concept that prescribes === checks; Concept 11 states the seed meaning outright and points at lesson 7. Full equality rules land at L7:1.",
      "=== is already used at L1:1 (quick-check why), L1:2 and L1:3 before this seed, and L1:6 prescribes === checks without spelling out no conversion; that wording arrives at L1:7 for !== and L1:10 for ===. Until the content seeds === earlier, the early recorded uses stay use-before-seed warnings."
    ),
    nameSeed(
      "!==",
      "L1:7",
      "seed",
      "Not equal, compared with no conversion: the negation of ===.",
      "L7:1",
      "Lesson 1 Concept 8 (NaN) states this meaning in its text and points at lesson 7 for the full equality rules.",
      "!== is already used at L1:6 (empty !== undefined, separating null from undefined) before this seed, and L1:6 does not spell out no conversion; that wording arrives at L1:7. Until the content seeds !== at or before L1:6, that early recorded use stays a use-before-seed warning."
    ),
    nameSeed(
      "==",
      "L7:mystery",
      "named-only",
      "Named only, conversion-first: == converts operands before comparing. Not for use yet; full rules in Lesson 7 Concept 2.",
      "L7:1",
      "No loose == use is recorded in lessons 1 to 6. It is first named in the lesson 7 intro and mystery ([] == ![]), as a pointer into Concept 2, not as a tool to use."
    ),
  ],
};
