// localStorage persistence for exercise Check answer results, mirroring
// quizStorage.js: pure functions, injected storage, defensive parsing.
//
// Shape on disk:
// { v: 1, checks: { "<lessonId>": { code, results, error, checkedAt } } }
//
// The exact code that was checked is stored with the result. A result
// is only restored for that exact code, so editing the exercise can
// never leave a stale pass attached to different code.

export const EXERCISE_CHECK_STORAGE_KEY = "learnjs.exercise-check.v1";

function cleanResults(results) {
  if (!Array.isArray(results)) return null;
  const clean = [];
  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    if (!result || typeof result !== "object") return null;
    if (typeof result.name !== "string" || typeof result.pass !== "boolean") return null;
    clean.push({
      name: result.name,
      pass: result.pass,
      detail: typeof result.detail === "string" ? result.detail : "",
    });
  }
  return clean;
}

function cleanEntry(entry) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
  if (typeof entry.code !== "string") return null;
  const results = entry.results === null ? null : cleanResults(entry.results);
  if (entry.results !== null && results === null) return null;
  const error = typeof entry.error === "string" && entry.error ? entry.error : null;
  if (results === null && error === null) return null;
  return {
    code: entry.code,
    results,
    error,
    checkedAt:
      typeof entry.checkedAt === "number" && Number.isFinite(entry.checkedAt)
        ? entry.checkedAt
        : null,
  };
}

export function parseExerciseChecks(raw) {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const source =
      parsed.checks && typeof parsed.checks === "object" && !Array.isArray(parsed.checks)
        ? parsed.checks
        : {};
    const checks = {};
    const ids = Object.keys(source);
    for (let i = 0; i < ids.length; i += 1) {
      if (!/^\d+$/.test(ids[i])) continue;
      const entry = cleanEntry(source[ids[i]]);
      if (entry) checks[ids[i]] = entry;
    }
    return checks;
  } catch (err) {
    return {};
  }
}

export function serializeExerciseChecks(checks) {
  return JSON.stringify({ v: 1, checks });
}

export function readExerciseCheckStorage(storage) {
  try {
    return parseExerciseChecks(storage.getItem(EXERCISE_CHECK_STORAGE_KEY));
  } catch (err) {
    return {};
  }
}

export function writeExerciseCheckStorage(storage, checks) {
  try {
    storage.setItem(EXERCISE_CHECK_STORAGE_KEY, serializeExerciseChecks(checks));
    return true;
  } catch (err) {
    return false;
  }
}

export function clearExerciseCheckStorage(storage) {
  try {
    storage.removeItem(EXERCISE_CHECK_STORAGE_KEY);
    return true;
  } catch (err) {
    return false;
  }
}

export function storedExerciseCheck(storage, lessonId, code) {
  if (!lessonId) return null;
  const entry = readExerciseCheckStorage(storage)[String(lessonId)];
  if (!entry || entry.code !== code) return null;
  return entry;
}

export function saveExerciseCheck(storage, lessonId, code, results, error) {
  if (!lessonId) return false;
  const entry = cleanEntry({ code, results, error, checkedAt: Date.now() });
  if (!entry) return false;
  const checks = readExerciseCheckStorage(storage);
  checks[String(lessonId)] = entry;
  return writeExerciseCheckStorage(storage, checks);
}

export function clearStoredExerciseCheck(storage, lessonId) {
  if (!lessonId) return false;
  const checks = readExerciseCheckStorage(storage);
  if (!checks[String(lessonId)]) return true;
  delete checks[String(lessonId)];
  return writeExerciseCheckStorage(storage, checks);
}
