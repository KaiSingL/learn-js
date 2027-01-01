import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { LESSONS } from "../src/data/lessons.js";
import { applyEditorKey } from "../src/lib/editorIndent.js";
import {
  applyModelSave,
  emptyLearningLoop,
  scheduleReview,
} from "../src/lib/learningLoop.js";
import { claimModal, isModalOpen, trapTabKey } from "../src/lib/modalOwnership.js";
import { migratePicked, optionKey, questionKey } from "../src/lib/quizPicks.js";
import { parseQuiz, serializeQuiz } from "../src/lib/quizStorage.js";
import { groupRules } from "../src/lib/rulesGrouping.js";
import { flattenTeaching } from "../src/studio/model.js";

const NOW = Date.UTC(2027, 0, 1);
const DAY = 24 * 60 * 60 * 1000;

describe("My note save integrity", function () {
  test("unchanged save does not reschedule, clearing removes note and review", function () {
    const first = applyModelSave(emptyLearningLoop(), 2, "Scope", "Closures keep bindings.", NOW);
    expect(first.changed).toBe(true);
    expect(first.state.reviews[0].dueAt).toBe(NOW + DAY);

    const unchanged = applyModelSave(first.state, 2, "Scope", "Closures keep bindings.", NOW + 5 * DAY);
    expect(unchanged.changed).toBe(false);
    expect(unchanged.state.reviews[0].dueAt).toBe(NOW + DAY);

    const cleared = applyModelSave(first.state, 2, "Scope", "  ", NOW + DAY);
    expect(cleared.cleared).toBe(true);
    expect(cleared.state.models["2"]).toBeUndefined();
    expect(cleared.state.reviews).toEqual([]);
  });

  test("a changed note reschedules with the new answer", function () {
    let state = scheduleReview(
      emptyLearningLoop(),
      { id: "model:2", lessonId: 2, kind: "model", prompt: "Explain", answer: "old" },
      NOW
    );
    state = applyModelSave(state, 2, "Scope", "new model", NOW + DAY).state;
    expect(state.reviews).toHaveLength(1);
    expect(state.reviews[0].answer).toBe("new model");
    expect(state.reviews[0].dueAt).toBe(NOW + 2 * DAY);
  });
});

describe("quiz pick keys", function () {
  const items = [
    { q: "First?", options: ["a", "b"], answer: 0 },
    { q: "Second?", options: ["c", "d"], answer: 1 },
  ];

  test("legacy index picks migrate to stable question and option keys", function () {
    const picked = migratePicked({ 0: 1, 1: 1, 9: 0 }, items);
    expect(picked[questionKey(items[0])]).toBe(optionKey("b"));
    expect(picked[questionKey(items[1])]).toBe(optionKey("d"));
    expect(Object.keys(picked)).toHaveLength(2);
  });

  test("reordering questions keeps picks on their question", function () {
    const picked = migratePicked(
      { [questionKey(items[1])]: optionKey("c") },
      [items[1], items[0]]
    );
    expect(picked[questionKey(items[1])]).toBe(optionKey("c"));
    expect(picked[questionKey(items[0])]).toBeUndefined();
  });

  test("question and option keys survive storage parsing, junk does not", function () {
    const key = questionKey(items[0]);
    const raw = serializeQuiz({
      quiz: { [key]: optionKey("b"), x: 2, "0": 0, [questionKey(items[1])]: "junk" },
    });
    expect(parseQuiz(raw)).toEqual({ quiz: { [key]: optionKey("b"), "0": 0 } });
  });
});

describe("rules grouping", function () {
  test("imperatives are actions, descriptions are facts", function () {
    const groups = groupRules([
      "Link prototypes with Object.create(Parent.prototype)",
      "Restore constructor after replacing the prototype",
      "call passes arguments one by one",
      "let throws in the temporal dead zone before its line",
      "await only inside async functions",
      "await registers the rest as a reaction",
    ]);
    expect(groups[0].label).toBe("Do this");
    expect(groups[0].items).toHaveLength(3);
    expect(groups[1].label).toBe("Know this");
    expect(groups[1].items).toHaveLength(3);
  });

  test("long groups split into continued chunks", function () {
    const groups = groupRules(LESSONS[13].checklist);
    expect(groups.map(function (g) { return g.items.length; })).toEqual([6, 5]);
    expect(groups[1].label).toContain("continued");
  });
});

describe("modal ownership and editor escape", function () {
  test("one modal owns the keyboard until it releases", function () {
    expect(isModalOpen()).toBe(false);
    const release = claimModal("diagram");
    expect(isModalOpen()).toBe(true);
    expect(isModalOpen("search")).toBe(true);
    expect(isModalOpen("diagram")).toBe(false);
    release();
    expect(isModalOpen()).toBe(false);
  });

  test("Escape continues the tab order after the editor", function () {
    const focused = [];
    function fakeElement(name) {
      return {
        name,
        tabIndex: 0,
        getClientRects: function () { return [{}]; },
        focus: function () { focused.push(name); },
        blur: function () { focused.push("blur"); },
      };
    }
    const before = fakeElement("before");
    const editor = fakeElement("editor");
    const after = fakeElement("after");
    editor.ownerDocument = {
      querySelectorAll: function () { return [before, editor, after]; },
    };
    let prevented = false;
    const event = {
      key: "Escape",
      shiftKey: false,
      currentTarget: editor,
      preventDefault: function () { prevented = true; },
    };
    expect(applyEditorKey(event, "var x = 1;", function () {})).toBe(true);
    expect(focused).toEqual(["after"]);
    expect(prevented).toBe(true);

    event.shiftKey = true;
    expect(applyEditorKey(event, "var x = 1;", function () {})).toBe(true);
    expect(focused).toEqual(["after", "before"]);
  });

  test("Tab wraps inside a dialog and recovers escaped focus", function () {
    const focused = [];
    function fakeElement(name, tabIndex) {
      return {
        name,
        tabIndex: tabIndex || 0,
        getClientRects: function () { return [{}]; },
        focus: function () { focused.push(name); },
      };
    }
    const first = fakeElement("first");
    const last = fakeElement("last");
    const backdrop = fakeElement("backdrop", -1);
    const container = {
      querySelectorAll: function () { return [backdrop, first, last]; },
    };
    function tabEvent(shiftKey) {
      return {
        key: "Tab",
        shiftKey: !!shiftKey,
        prevented: false,
        preventDefault: function () { this.prevented = true; },
      };
    }
    // Forward from the last control wraps to the first, skipping the
    // invisible backdrop close (tabIndex -1).
    expect(trapTabKey(tabEvent(false), container, last)).toBe(true);
    expect(trapTabKey(tabEvent(true), container, first)).toBe(true);
    // Focus dropped on the body (clicked a non-focusable area) is
    // pulled back inside.
    expect(trapTabKey(tabEvent(false), container, null)).toBe(true);
    expect(trapTabKey(tabEvent(true), container, null)).toBe(true);
    // Mid-cycle Tab is left to the browser.
    expect(trapTabKey(tabEvent(false), container, first)).toBe(false);
    expect(focused).toEqual(["first", "last", "first", "last"]);
  });
});

describe("closure diagram", function () {
  test("two function-object doors converge on one shared count cell", function () {
    const component = readFileSync(
      new URL("../src/components/MemoryDiagram.jsx", import.meta.url),
      "utf8"
    );
    expect(component).toContain('INC["increment()<br/>function object<br/>count = count + 1"]');
    expect(component).toContain('RST["reset()<br/>function object<br/>count = 0"]');
    expect(component).toContain('COUNT["one shared binding cell<br/>count = 3');
    expect(component.match(/closure \/ environment reference"\| COUNT/g)).toHaveLength(2);
    expect(component).toContain("reset() writes count = 0");
    expect(component).toContain("and writes count = 1");
    expect(component).toContain("not two copies");
    const lesson = LESSONS.find(function (item) { return item.id === 2; });
    const concept = lesson.concepts.find(function (item) { return item.diagram === "closure"; });
    expect(concept.diagramTitle).toBe("Closure: two doors, one shared count cell");
    expect(concept.diagramLabels.join(" ")).toContain("not two copies");
  });
});

describe("presentation cascade and studio awareness", function () {
  test("lesson prose lives in the components layer so utilities win", function () {
    const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");
    const componentsAt = css.lastIndexOf("@layer components");
    const proseAt = css.indexOf(".lesson-prose {");
    expect(componentsAt).toBeGreaterThan(-1);
    expect(proseAt).toBeGreaterThan(componentsAt);
    expect(css).toContain("textarea.code-editor");
  });

  test("studio exercise title uses exerciseTask and My note carries prompt and terms", function () {
    const steps = flattenTeaching(LESSONS, {});
    const exercise = steps.find(function (step) { return step.id === "L4:exercise"; });
    expect(exercise.title).toContain("myBind(fn, ctx, ...presetArgs)");
    expect(exercise.meta.hasTask).toBe(true);
    expect(exercise.meta.constraintCount).toBeGreaterThan(0);
    const model = steps.find(function (step) { return step.id === "L4:model"; });
    expect(model.meta.notePrompt).toContain("What decides this");
    expect(model.meta.noteTerms).toContain("call site");
  });

  test("exercise reset base is the starter and editor edits clear checks centrally", function () {
    const playground = readFileSync(
      new URL("../src/components/Playground.jsx", import.meta.url),
      "utf8"
    );
    expect(playground).toContain("code: initialCode || presetInitial.code");
    expect(playground).toContain("applyEditorKey(event, code, changeCode)");
    expect(playground).toContain("Undo reset");
    expect(playground).toContain('embedded ? "Reset to the starter code"');
  });

  test("in-flight runs carry a generation token and one accent primary", function () {
    const playground = readFileSync(
      new URL("../src/components/Playground.jsx", import.meta.url),
      "utf8"
    );
    expect(playground).toContain("generation !== generationRef.current");
    expect(playground).toContain("invalidateRun()");
    // The console/preview toggle is a neutral segmented control; Run
    // (or Check answer embedded) is the only accent primary.
    expect(playground).not.toContain('mode === "console" ? "bg-accent');
    expect(playground).not.toContain('mode === "preview" ? "bg-accent');
    const lessonCard = readFileSync(
      new URL("../src/components/LessonCard.jsx", import.meta.url),
      "utf8"
    );
    expect(lessonCard).toContain("onPrimaryChange={exercisePrimary}");
    expect(lessonCard).not.toContain('step.id === "exercise" || step.id === "quiz"');
    const quiz = readFileSync(new URL("../src/components/Quiz.jsx", import.meta.url), "utf8");
    // Bottom Next: My note stays clickable but quiet until the whole
    // Final check is answered; only then may it turn accent.
    expect(quiz).toContain("(!answered ||");
  });

  test("diagram mount failures fall back and the zoom area is focusable", function () {
    const diagram = readFileSync(
      new URL("../src/components/MemoryDiagram.jsx", import.meta.url),
      "utf8"
    );
    expect(diagram).toContain("result = pele.mount(containerRef.current, diagram.source)");
    expect(diagram).toContain("inlineRetryKey");
    expect(diagram).toContain("fullscreenRetryKey");
    expect(diagram).toContain("tabIndex={0}");
    expect(diagram).toContain("trapTabKey(event, dialogRef.current");
  });

  test("safe-area left/right and editor focus outline are styled", function () {
    const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");
    expect(css).toContain("--safe-left: env(safe-area-inset-left, 0px)");
    expect(css).toContain("--safe-right: env(safe-area-inset-right, 0px)");
    expect(css).toContain("textarea.code-editor:focus-visible");
  });

  test("studio, CLI and page titles carry no em dashes", function () {
    for (const path of [
      "../src/studio/Studio.jsx",
      "../src/studio/Inspector.jsx",
      "../src/studio/model.js",
      "../scripts/studio.mjs",
      "../index.html",
      "../concept-studio.html",
    ]) {
      const text = readFileSync(new URL(path, import.meta.url), "utf8");
      expect(text).not.toContain("\u2014");
    }
  });
});
