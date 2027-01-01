import { describe, expect, test } from "bun:test";
import {
  clearExerciseCheckStorage,
  clearStoredExerciseCheck,
  parseExerciseChecks,
  saveExerciseCheck,
  storedExerciseCheck,
} from "../src/lib/exerciseCheckStorage.js";

function memoryStorage() {
  const values = {};
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : null;
    },
    setItem(key, value) {
      values[key] = String(value);
    },
    removeItem(key) {
      delete values[key];
    },
  };
}

describe("exercise check storage", () => {
  test("a checked result is restored for the exact code that was checked", () => {
    const storage = memoryStorage();
    const results = [
      { name: "swap works", pass: true, detail: "" },
      { name: "keeps other keys", pass: false, detail: "expected 1" },
    ];
    expect(saveExerciseCheck(storage, 1, "var a = 1;", results, null)).toBe(true);
    expect(storedExerciseCheck(storage, 1, "var a = 1;").results).toEqual(results);
  });

  test("edited code does not inherit the old result", () => {
    const storage = memoryStorage();
    saveExerciseCheck(storage, 1, "var a = 1;", [{ name: "ok", pass: true, detail: "" }], null);
    expect(storedExerciseCheck(storage, 1, "var a = 2;")).toBeNull();
  });

  test("check errors are stored too", () => {
    const storage = memoryStorage();
    saveExerciseCheck(storage, 2, "broken", null, "ReferenceError: x is not defined");
    expect(storedExerciseCheck(storage, 2, "broken").error).toContain("ReferenceError");
  });

  test("clearing one lesson keeps other lessons", () => {
    const storage = memoryStorage();
    saveExerciseCheck(storage, 1, "a", [{ name: "ok", pass: true, detail: "" }], null);
    saveExerciseCheck(storage, 2, "b", [{ name: "ok", pass: true, detail: "" }], null);
    clearStoredExerciseCheck(storage, 1);
    expect(storedExerciseCheck(storage, 1, "a")).toBeNull();
    expect(storedExerciseCheck(storage, 2, "b")).not.toBeNull();
  });

  test("broken or junk storage parses empty and clear removes everything", () => {
    const storage = memoryStorage();
    expect(parseExerciseChecks("not json")).toEqual({});
    expect(parseExerciseChecks('{"checks":{"x":{},"1":{"code":3}}}')).toEqual({});
    saveExerciseCheck(storage, 1, "a", [{ name: "ok", pass: true, detail: "" }], null);
    clearExerciseCheckStorage(storage);
    expect(storedExerciseCheck(storage, 1, "a")).toBeNull();
  });
});
