import { describe, expect, test } from "bun:test";
import { CHEATSHEET } from "../src/data/cheatsheet.js";
import { LESSONS } from "../src/data/lessons.js";
import { MYSTERIES } from "../src/data/mysteries.js";
import { PROJECT_STEPS } from "../src/data/project.js";
import { lintSource } from "../src/lib/lint.js";
import { PRESETS } from "../src/lib/presets.js";

function expectClean(label, code) {
  // Match the playground gate: only error-severity violations block. Tier 1
  // notes (let/const, async/await) are allowed where the lesson teaches them.
  const violations = lintSource(code).filter(function (item) {
    return item.severity === "error";
  });
  if (violations.length > 0) {
    const details = violations
      .map(function (item) {
        return "  line " + item.line + ":" + item.col + "  " + item.ruleId + "  " + item.found;
      })
      .join("\n");
    throw new Error(label + " contains forbidden syntax:\n" + details);
  }
}

describe("curriculum shape", function () {
  test("has sixteen lessons numbered 1 to 16", function () {
    expect(LESSONS.length).toBe(16);
    const ids = LESSONS.map(function (lesson) {
      return lesson.id;
    });
    expect(ids).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
  });

  function expectOptionItem(label, item) {
    expect(item.q.length).toBeGreaterThan(0);
    expect(item.options.length).toBeGreaterThanOrEqual(2);
    expect(item.answer).toBeGreaterThanOrEqual(0);
    expect(item.answer).toBeLessThan(item.options.length);
    expect(item.why.length).toBeGreaterThan(10);
  }

  test("every lesson is complete", function () {
    for (let i = 0; i < LESSONS.length; i += 1) {
      const lesson = LESSONS[i];
      expect(lesson.title.length).toBeGreaterThan(0);
      expect(lesson.goal.length).toBeGreaterThan(0);
      if (lesson.concepts) {
        // interleaved concept segments — the required shape
        expect(lesson.intro.length).toBeGreaterThan(40);
        expect(lesson.concepts.length).toBeGreaterThanOrEqual(4);
        for (let c = 0; c < lesson.concepts.length; c += 1) {
          const concept = lesson.concepts[c];
          const label = "Lesson " + lesson.id + " concept " + (c + 1);
          expect(concept.heading.length).toBeGreaterThan(0);
          expect(concept.text.length).toBeGreaterThan(20);
          expect(concept.purpose.length).toBeGreaterThan(10);
          expect(concept.code.length).toBeGreaterThan(10);
          if (concept.check) {
            expectOptionItem(label + " check", concept.check);
          }
        }
      } else {
        throw new Error("Lesson " + lesson.id + " has no concepts — every lesson must be segmented");
      }
      expect(lesson.starter.length).toBeGreaterThan(20);
      expect(lesson.exercise.length).toBeGreaterThan(20);
      expect(lesson.solutions.length).toBeGreaterThan(0);
      expect(lesson.checklist.length).toBeGreaterThanOrEqual(4);
      expect(lesson.realTalk.length).toBeGreaterThan(20);
      expect(lesson.quiz.length).toBeGreaterThanOrEqual(2);
    }
  });

  test("migrated lessons have unique concept headings", function () {
    for (let i = 0; i < LESSONS.length; i += 1) {
      const lesson = LESSONS[i];
      if (!lesson.concepts) continue;
      const seen = {};
      for (let c = 0; c < lesson.concepts.length; c += 1) {
        const heading = lesson.concepts[c].heading;
        if (seen[heading]) {
          throw new Error("Lesson " + lesson.id + " repeats concept heading: " + heading);
        }
        seen[heading] = true;
      }
    }
  });

  test("every quiz question names a concept taught in this or an earlier lesson", function () {
    const taught = new Set();
    for (let i = 0; i < LESSONS.length; i += 1) {
      const lesson = LESSONS[i];
      if (lesson.concepts) {
        for (let c = 0; c < lesson.concepts.length; c += 1) {
          taught.add(lesson.concepts[c].heading);
        }
        for (let q = 0; q < lesson.quiz.length; q += 1) {
          const tag = lesson.quiz[q].tests;
          if (typeof tag !== "string" || !taught.has(tag)) {
            throw new Error(
              "Lesson " + lesson.id + " quiz " + (q + 1) +
                " does not name a taught concept (got: " + tag + ")"
            );
          }
        }
      }
    }
    expect(taught.size).toBeGreaterThanOrEqual(7); // lesson 1 alone teaches 7
  });

  test("every quiz answer points at a real option", function () {
    for (let i = 0; i < LESSONS.length; i += 1) {
      const lesson = LESSONS[i];
      for (let q = 0; q < lesson.quiz.length; q += 1) {
        expectOptionItem("Lesson " + lesson.id + " quiz " + (q + 1), lesson.quiz[q]);
      }
    }
  });

  test("every lesson has unique titles", function () {
    const seen = {};
    for (let i = 0; i < LESSONS.length; i += 1) {
      expect(seen[LESSONS[i].title]).toBeUndefined();
      seen[LESSONS[i].title] = true;
    }
  });
});

describe("lesson code obeys the course rules", function () {
  test("concept samples are clean", function () {
    for (let i = 0; i < LESSONS.length; i += 1) {
      const lesson = LESSONS[i];
      if (!lesson.concepts) continue;
      for (let c = 0; c < lesson.concepts.length; c += 1) {
        const concept = lesson.concepts[c];
        // Concepts may use Tier 1 features explicitly (let/const notes),
        // matching the playground gate where only errors block Run.
        const errors = lintSource(concept.code).filter(function (violation) {
          // Lesson 13 teaches async/await itself; its snippets carry the
          // construct under discussion (same carve-out as let/const notes).
          return violation.severity === "error";
        });
        if (errors.length > 0) {
          const details = errors
            .map(function (item) {
              return "  line " + item.line + ":" + item.col + "  " + item.ruleId + "  " + item.found;
            })
            .join("\n");
          throw new Error(
            "Lesson " + lesson.id + " concept " + (c + 1) + " (" + concept.heading + ") contains Tier 2 syntax:\n" + details
          );
        }
      }
    }
  });

  test("every lesson opens with a sugar preview", function () {
    for (let i = 0; i < LESSONS.length; i += 1) {
      const preview = LESSONS[i].sugarPreview;
      expect(preview).toBeDefined();
      expect(preview.text.length).toBeGreaterThan(20);
      expect(preview.code.length).toBeGreaterThan(20);
    }
  });

  test("sugar contrast concepts pair sugar with a clean real form", function () {
    // Lessons whose sugar was previously named but never shown: each must
    // carry a codeSugar snippet (recognition only, never run) beside the
    // lint-clean real form in code.
    const required = [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 14, 15, 16];
    for (let i = 0; i < required.length; i += 1) {
      const lesson = LESSONS.find(function (item) { return item.id === required[i]; });
      const contrasts = lesson.concepts.filter(function (concept) { return concept.codeSugar; });
      expect(contrasts.length).toBeGreaterThan(0);
      for (let c = 0; c < contrasts.length; c += 1) {
        expect(contrasts[c].codeSugar.length).toBeGreaterThan(20);
        expect(contrasts[c].codeSugar).not.toBe(contrasts[c].code);
        expect(contrasts[c].check).toBeDefined();
      }
    }
  });

  test("starter samples are clean", function () {
    for (let i = 0; i < LESSONS.length; i += 1) {
      expectClean("Lesson " + LESSONS[i].id + " starter", LESSONS[i].starter);
    }
  });

  test("solution samples are clean", function () {
    for (let i = 0; i < LESSONS.length; i += 1) {
      const lesson = LESSONS[i];
      for (let s = 0; s < lesson.solutions.length; s += 1) {
        expectClean(
          "Lesson " + lesson.id + " solution " + (s + 1),
          lesson.solutions[s].code
        );
      }
    }
  });

  test("solutions have a note and a title", function () {
    for (let i = 0; i < LESSONS.length; i += 1) {
      for (let s = 0; s < LESSONS[i].solutions.length; s += 1) {
        expect(LESSONS[i].solutions[s].title.length).toBeGreaterThan(0);
        expect(LESSONS[i].solutions[s].note.length).toBeGreaterThan(10);
      }
    }
  });
});

describe("cheatsheet", function () {
  test("has a useful number of mappings", function () {
    expect(CHEATSHEET.length).toBeGreaterThanOrEqual(25);
  });

  test("every real side obeys the course rules", function () {
    for (let i = 0; i < CHEATSHEET.length; i += 1) {
      expectClean("Cheatsheet row " + (i + 1) + " (" + CHEATSHEET[i].sugar + ")", CHEATSHEET[i].real);
    }
  });

  test("every row has a sugar, a real form and a reason", function () {
    for (let i = 0; i < CHEATSHEET.length; i += 1) {
      expect(CHEATSHEET[i].sugar.length).toBeGreaterThan(0);
      expect(CHEATSHEET[i].real.length).toBeGreaterThan(0);
      expect(CHEATSHEET[i].why.length).toBeGreaterThan(10);
      expect(CHEATSHEET[i].cat.length).toBeGreaterThan(0);
    }
  });
});

describe("final project", function () {
  test("has six runnable steps", function () {
    expect(PROJECT_STEPS.length).toBe(6);
  });

  test("every step is clean and has a checkpoint", function () {
    for (let i = 0; i < PROJECT_STEPS.length; i += 1) {
      const step = PROJECT_STEPS[i];
      expect(step.checkpoint.length).toBeGreaterThan(10);
      expect(step.note.length).toBeGreaterThan(10);
      expectClean("Project step " + step.id, step.code);
    }
  });

  test("the reference step includes both deliverables", function () {
    const last = PROJECT_STEPS[PROJECT_STEPS.length - 1];
    expect(last.code.indexOf("EventEmitter.prototype.once")).not.toBe(-1);
    expect(last.code.indexOf("function $(selector")).not.toBe(-1);
    expect(last.code.indexOf("function attr(")).not.toBe(-1);
  });
});

describe("playground presets", function () {
  test("all preset code obeys the course rules", function () {
    for (let i = 0; i < PRESETS.length; i += 1) {
      expectClean("Preset " + PRESETS[i].id, PRESETS[i].code);
    }
  });

  test("preset ids are unique", function () {
    const seen = {};
    for (let i = 0; i < PRESETS.length; i += 1) {
      expect(seen[PRESETS[i].id]).toBeUndefined();
      seen[PRESETS[i].id] = true;
    }
  });
});

describe("Batch C presentation fields", function () {
  test("every lesson has a My note prompt, key terms and structured exercise fields", function () {
    for (const lesson of LESSONS) {
      const label = "Lesson " + lesson.id;
      expect(lesson.notePrompt.length, label).toBeGreaterThan(30);
      expect(lesson.noteTerms.length, label).toBeGreaterThanOrEqual(3);
      expect(lesson.exerciseTask.length, label).toBeGreaterThan(20);
      expect(lesson.exerciseConstraints.length, label).toBeGreaterThanOrEqual(1);
      expect(lesson.exerciseDoneWhen.length, label).toBeGreaterThanOrEqual(1);
      for (const item of [...lesson.exerciseConstraints, ...lesson.exerciseDoneWhen]) {
        expect(item.length, label).toBeGreaterThan(10);
      }
    }
  });

  test("every sugar contrast carries a sugar/real mapping", function () {
    let contrasts = 0;
    for (const lesson of LESSONS) {
      for (const concept of lesson.concepts) {
        if (!concept.codeSugar) continue;
        contrasts += 1;
        expect(concept.sugarMap.length, concept.heading).toBeGreaterThanOrEqual(1);
        for (const row of concept.sugarMap) {
          expect(row.sugar.length, concept.heading).toBeGreaterThan(3);
          expect(row.real.length, concept.heading).toBeGreaterThan(10);
        }
      }
    }
    expect(contrasts).toBe(24);
  });

  test("the L16 comparison table has a caption and plain boolean cells", function () {
    const lesson = LESSONS.find(function (item) { return item.id === 16; });
    const concept = lesson.concepts.find(function (item) { return item.table; });
    expect(concept.table.caption.length).toBeGreaterThan(40);
    expect(concept.table.columns).toEqual([
      "Operation on copied",
      "copied = original (alias)",
      "copied = { ...original } (shallow copy)",
    ]);
    const booleanCells = concept.table.rows.slice(0, 2).flatMap(function (row) { return row.slice(1); });
    expect(booleanCells).toEqual(["true", "false", "true", "true"]);
    for (const row of concept.table.rows) {
      expect(row.length).toBe(concept.table.columns.length);
    }
  });

  test("Batch B names are defined or seeded before their first spend", function () {
    function conceptText(lessonId, index) {
      const lesson = LESSONS.find(function (item) { return item.id === lessonId; });
      return lesson.concepts[index].text;
    }
    // Parameter vs argument: defined in the mystery stem, then Concept 1.
    expect(MYSTERIES[3].q).toContain("parameter, the name");
    expect(MYSTERIES[3].q).toContain("argument values");
    expect(conceptText(3, 0)).toContain("a parameter is a name declared");
    expect(conceptText(3, 0)).toContain("an argument is a value passed");
    // Method: defined at its first spend in L3, before L4 Sugar/borrowing.
    expect(conceptText(3, 2)).toContain("a method is a function stored as a property");
    expect(conceptText(3, 2).indexOf("a method is"))
      .toBeLessThan(conceptText(3, 2).indexOf("array methods"));
    // Dog.prototype seeded in L5 Concept 1, before shared methods in Concept 2.
    expect(conceptText(5, 0)).toContain("its own prototype property");
    expect(conceptText(5, 0)).toContain("rex.prototype reads as undefined");
    // try/catch and error.name seeded at first spend, L6 Concept 5.
    expect(conceptText(6, 4)).toContain("taught in full in lesson 11");
    expect(conceptText(6, 4)).toContain("error.name is a string naming the error type");
    // Hint: all three kinds defined in L7 Concept 2, before the quiz spends default.
    expect(conceptText(7, 1)).toContain("A number hint");
    expect(conceptText(7, 1)).toContain("A string hint");
    expect(conceptText(7, 1)).toContain("default hint is what + gives");
    // || taught in L7, before load-bearing L15 fallback and L16 condition.
    expect(conceptText(7, 2)).toContain("left || right returns left");
    expect(conceptText(7, 2)).toContain("short-circuits");
    expect(conceptText(15, 0)).toContain("lesson 7's || fallback");
    expect(conceptText(16, 3)).toContain("lesson 7's || inside a condition");
    // Array.prototype inside an L8 concept, not only the quiz.
    expect(conceptText(8, 3)).toContain("Array.prototype is its prototype property");
    expect(conceptText(8, 3)).toContain("every array links to Array.prototype");
    // Promise settled mapping and Promise.resolve defined in L12.
    expect(conceptText(12, 1)).toContain("resolve(value)");
    expect(conceptText(12, 1)).toContain("moves it to fulfilled");
    expect(conceptText(12, 1)).toContain("reject(reason) moves it to rejected");
    expect(conceptText(12, 1)).toContain("Settled means no longer pending");
    expect(conceptText(12, 3)).toContain("Promise.resolve(value) returns a promise");
    expect(conceptText(12, 3)).toContain("already fulfilled with value");
    // Date, JSON direction and ISO string seeded in L16 Concept 5.
    expect(conceptText(16, 4)).toContain("Date is the built-in constructor");
    expect(conceptText(16, 4)).toContain("JSON.stringify(value) converts object to JSON text");
    expect(conceptText(16, 4)).toContain("JSON.parse(text) converts text back");
    expect(conceptText(16, 4)).toContain("ISO string");
    // slice.call borrowing explained step by step in L15 Concept 2.
    expect(conceptText(15, 1)).toContain("method borrowing");
    expect(conceptText(15, 1)).toContain("arguments has no slice of its own");
    expect(conceptText(15, 1)).toContain("this set to arguments");
  });

  test("Batch C minor terms are seeded before their first spend", function () {
    function lesson(id) {
      return LESSONS.find(function (item) { return item.id === id; });
    }
    function conceptText(lessonId, index) {
      return lesson(lessonId).concepts[index].text;
    }
    // L1 truthiness/falsy defined before the isFalsy exercise spends them.
    expect(conceptText(1, 6)).toContain("those are the falsy values");
    expect(conceptText(1, 6)).toContain("truthiness is that yes-or-no reading");
    // L2 callback in the mystery stem; arrow and ++ in Sugar first text.
    expect(MYSTERIES[2].q).toContain("called a callback");
    expect(lesson(2).sugarPreview.text).toContain("scheduledIndex++ adds 1");
    expect(lesson(2).sugarPreview.text).toContain("arrow function, the short function spelling");
    // Qualifiers Leon corrected before: var scope and assignment sugar.
    expect(lesson(2).checklist).toContain(
      "Only functions create a new scope for var; let and const are block-scoped"
    );
    expect(lesson(6).checklist).toContain(
      "Assignment creating a new own data property is sugar for all three flags true"
    );
    expect(conceptText(6, 0)).toContain("creates a new own data property");
    expect(conceptText(6, 0)).toContain("Object.getOwnPropertyDescriptor returns that descriptor");
    // L8 ternary in Sugar first; allocation and higher-order in the intro.
    expect(lesson(8).sugarPreview.text).toContain("ternary choice, picking 1 when");
    expect(lesson(8).intro).toContain("called higher-order");
    expect(conceptText(8, 5)).toContain("creation of a new array in memory is the allocation");
    // L9 export seeded in Sugar first; class strictness in the sugar concept.
    expect(lesson(9).sugarPreview.text).toContain("export marks saveSettings as a name");
    expect(conceptText(9, 4)).toContain("class bodies are strict too");
    // L10 frame, single-threaded, task queue and macrotask in concept text.
    expect(conceptText(10, 0)).toContain("single-threaded for your code");
    expect(conceptText(10, 0)).toContain("pushes a frame, one call's entry");
    expect(conceptText(10, 1)).toContain("wait in the task queue");
    expect(conceptText(10, 1)).toContain("often called a macrotask");
    // L11 Error constructor, err.name and stack glossed in Concept 1.
    expect(conceptText(11, 0)).toContain("built-in Error constructor");
    expect(conceptText(11, 0)).toContain("err.name reads that type name");
    expect(conceptText(11, 0)).toContain("its stack, where the engine provides it");
    // L12 response.json seeded in Sugar first; omitted-engine list glossed;
    // the promise finally distractor is gone from the quiz.
    expect(lesson(12).sugarPreview.text).toContain("response.json() reads the response body");
    expect(conceptText(12, 8)).toContain("thenable adoption (following an object with a then method)");
    expect(conceptText(12, 8)).toContain("unhandled-rejection reporting (warning when a rejection has no catch)");
    const l12Options = lesson(12).quiz.flatMap(function (item) { return item.options; });
    expect(l12Options).not.toContain("finally(fn)");
    // Cross-lesson prose terms: signature/shape, lexical, spec,
    // environment record and [[Prototype]] notation.
    expect(conceptText(4, 2)).toContain("different signature, a different shape and order");
    expect(conceptText(4, 6)).toContain("called lexical this");
    expect(lesson(7).realTalk).toContain("the spec, the language specification");
    expect(lesson(2).realTalk).toContain("called the environment record");
    expect(lesson(5).realTalk).toContain("[[Prototype]], the console label for its internal prototype link");
    // L14 factory, well-known key, while; && taught beside || in L7.
    expect(conceptText(14, 1)).toContain("A factory is a function whose job is to make and return");
    expect(conceptText(14, 8)).toContain("well-known key: a built-in Symbol key");
    expect(conceptText(14, 10)).toContain("while repeats its block while the condition is truthy");
    expect(conceptText(7, 2)).toContain("left && right returns left when left is falsy");
    // L15 splice, +=, node:events specifier, call-spread one concept early.
    expect(conceptText(15, 2)).toContain("splice is the array method that removes or inserts in place");
    expect(lesson(15).sugarPreview.text).toContain("count += 1 is count = count + 1");
    expect(lesson(15).sugarPreview.text).toContain("module specifier, where the import loads from");
    expect(lesson(15).sugarPreview.text).toContain("node:events names Node's built-in events module");
    expect(conceptText(15, 5)).toContain("listener(...args) in the call spreads that array back out");
    // L16 object-spread own-enumerable semantics in concept text, not quiz only.
    expect(conceptText(16, 2)).toContain("the own enumerable ones, directly on original");
    expect(conceptText(16, 5)).toContain("copies each own enumerable top-level property");
  });

  test("split concepts stay one idea each in the priority lessons", function () {
    const headings = {};
    for (const lesson of LESSONS) {
      headings[lesson.id] = lesson.concepts.map(function (concept) { return concept.heading; });
    }
    // L14 yield: out, in, hand-written are separate steps.
    expect(headings[14]).toContain("yield hands a value out and parks the body");
    expect(headings[14]).toContain("yield is a two-way slot: hands a value out, takes one in");
    expect(headings[14]).toContain("Hand-written: next(arg) feeds the parked line");
    // L15 once: registration stage, then trigger stage.
    expect(headings[15].indexOf("once: react to the first emit only"))
      .toBeLessThan(headings[15].indexOf("The first emit runs the wrapper, which removes itself"));
    // L12 engine: three assembly stages in order.
    const engine = headings[12].filter(function (h) { return h.startsWith("Build the promise engine by hand"); });
    expect(engine.length).toBe(3);
    // No priority concept text runs to essay length any more.
    for (const id of [8, 11, 12, 14, 15, 16]) {
      const lesson = LESSONS.find(function (item) { return item.id === id; });
      for (const concept of lesson.concepts) {
        expect(concept.text.length, concept.heading).toBeLessThanOrEqual(700);
        for (const line of concept.code.split("\n")) {
          expect(line.length, concept.heading).toBeLessThanOrEqual(80);
        }
      }
    }
  });
});
