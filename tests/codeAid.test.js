import { describe, expect, test } from "bun:test";
import {
  readUnderlinePref,
  writeUnderlinePref,
  UNDERLINE_STORAGE_KEY,
} from "../src/lib/codeAid.js";

function makeStorage(seed) {
  const map = seed || {};
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null;
    },
    setItem(key, value) {
      map[key] = String(value);
    },
    removeItem(key) {
      delete map[key];
    },
  };
}

describe("underline preference", function () {
  test("defaults to off when nothing is stored", function () {
    expect(readUnderlinePref(makeStorage())).toBe(false);
  });

  test("off and garbage values read as off", function () {
    expect(readUnderlinePref(makeStorage({ [UNDERLINE_STORAGE_KEY]: "off" }))).toBe(false);
    expect(readUnderlinePref(makeStorage({ [UNDERLINE_STORAGE_KEY]: "true" }))).toBe(false);
  });

  test("write then read returns the same preference", function () {
    const storage = makeStorage();
    writeUnderlinePref(storage, true);
    expect(readUnderlinePref(storage)).toBe(true);
    writeUnderlinePref(storage, false);
    expect(readUnderlinePref(storage)).toBe(false);
  });

  test("write overwrites the previous value", function () {
    const storage = makeStorage();
    writeUnderlinePref(storage, true);
    writeUnderlinePref(storage, false);
    expect(storage.getItem(UNDERLINE_STORAGE_KEY)).toBe("off");
  });

  test("a storage that throws is handled silently", function () {
    const throwing = {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
    };
    expect(readUnderlinePref(throwing)).toBe(false);
    expect(writeUnderlinePref(throwing, true)).toBe(false);
  });
});
