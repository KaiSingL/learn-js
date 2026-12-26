import { describe, expect, test } from "bun:test";
import { LESSONS } from "../src/data/lessons.js";
import {
  buildExerciseCheckCode,
  getExerciseCheck,
  parseExerciseCheckResult,
} from "../src/lib/exerciseChecks.js";
import { PRESETS } from "../src/lib/presets.js";

async function runCheck(code, lessonId) {
  const originalLog = console.log;
  console.log = function () {};
  try {
    const result = await eval(buildExerciseCheckCode(code, lessonId));
    return parseExerciseCheckResult(result);
  } catch (err) {
    return [{ name: "runtime", pass: false, detail: err.message }];
  } finally {
    console.log = originalLog;
  }
}

function passingCode(lesson) {
  if (lesson.id === 10) {
    return lesson.starter
      .replace("// 1. ?", "// 1. A")
      .replace("// 2. ?", "// 2. C")
      .replace("// 3. ?", "// 3. B");
  }
  if (lesson.id === 16) return lesson.solutions[1].code;
  return lesson.solutions[0].code;
}

describe("exercise answer checks", function () {
  test("every lesson has a check and its starter preset exposes it", function () {
    for (const lesson of LESSONS) {
      expect(getExerciseCheck(lesson.id)).not.toBeNull();
      const preset = PRESETS.find(function (item) {
        return item.id === "lesson-" + lesson.id + "-starter";
      });
      expect(preset.checkLessonId).toBe(lesson.id);
    }
  });

  test("the reference answer passes every lesson check", async function () {
    for (const lesson of LESSONS) {
      const results = await runCheck(passingCode(lesson), lesson.id);
      const failures = results.filter(function (result) {
        return !result.pass;
      });
      if (failures.length > 0) {
        throw new Error(
          "Lesson " + lesson.id + " reference answer failed: " + JSON.stringify(failures)
        );
      }
      expect(results.length).toBeGreaterThan(0);
    }
  });

  test("no untouched starter passes its lesson check", async function () {
    for (const lesson of LESSONS) {
      const results = await runCheck(lesson.starter, lesson.id);
      expect(
        results.some(function (result) {
          return !result.pass;
        })
      ).toBe(true);
    }
  });

  test("a wrong answer reports the failing case", async function () {
    const results = await runCheck(
      "function isFalsy(value) { return value === false; }",
      1
    );
    expect(results[0].pass).toBe(false);
    expect(results[0].detail).toContain("expected true, got false");
  });

  test("result parsing accepts the sandbox-quoted marker string", async function () {
    const results = await runCheck(passingCode(LESSONS[13]), 14);
    const quoted = JSON.stringify(
      "__LEARN_JS_EXERCISE_CHECK__:" + JSON.stringify(results)
    );
    expect(parseExerciseCheckResult(quoted)).toEqual(results);
  });

  test("result parsing ignores ordinary completion values", function () {
    expect(parseExerciseCheckResult("42")).toBeNull();
    expect(parseExerciseCheckResult(undefined)).toBeNull();
  });
});
