import { describe, expect, test } from "bun:test";
import { CHEATSHEET } from "../src/data/cheatsheet.js";
import { LESSONS } from "../src/data/lessons.js";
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
