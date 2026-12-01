// localStorage persistence for the code-reading aid: underline capital
// letters inside code blocks. Mirrors quizStorage patterns: pure functions,
// injected storage, defensive reads.
//
// Shape on disk: the plain string "on" or "off" under one key. Anything else
// (missing, garbage, blocked storage) reads as the default, off.

export const UNDERLINE_STORAGE_KEY = "learnjs.codeAid.underlineCapitals";

export function readUnderlinePref(storage) {
  try {
    return storage.getItem(UNDERLINE_STORAGE_KEY) === "on";
  } catch (err) {
    return false;
  }
}

export function writeUnderlinePref(storage, on) {
  try {
    storage.setItem(UNDERLINE_STORAGE_KEY, on ? "on" : "off");
    return true;
  } catch (err) {
    return false;
  }
}
