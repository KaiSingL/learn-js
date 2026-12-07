// Splits lesson prose into plain and code runs, so components can render
// code-looking fragments in the mono font. Heuristic by design — no parsing:
// a run qualifies when it is an explicit `backtick` span (data markup wins),
// a quoted string, a dotted path or call, a bare built-in keyword or course
// term, a multi-word course term, or an assignment whose value is
// code-shaped. Matching is case-insensitive so sentence-start "This" reads
// the same as mid-sentence "this".
//
// Known limits, accepted on purpose:
//   - an assignment to a plain name needs a trailing ; ("var alias = rex;"
//     matches, "does = actually copy" stays plain prose),
//   - arithmetic right-hand sides ("i = i + 1") stay plain,
//   - "return" is not a term: "early return" reads as English,
//   - "then" is code-use only: ".then(" and "then(...)" chip via the dotted
//     and call rules; English "then" (order narration) stays plain.

// Course vocabulary that is always rendered as code. Single words first,
// then phrases; extend both lists when a new term joins the course.
// Entries may contain regex metacharacters (function*, for...of) — the
// builder escapes them.
export const PROSE_CODE_TERMS = [
  "var", "let", "const", "typeof", "undefined", "null", "true", "false",
  "new", "delete", "globalThis", "window", "NaN", "TypeError",
  "ReferenceError", "SyntaxError", "setTimeout", "Symbol", "arguments",
  "this", "promise", "prototype", "closure", "hoisting", "TDZ", "IIFE",
  "generator", "iterator", "executor", "microtask", "accumulator",
  "callback", "catch", "finally", "instanceof", "yield", "getter", "setter",
  "pending", "fulfilled", "rejected", "settled", "coercion",
];

export const PROSE_CODE_PHRASES = [
  "strict mode", "sloppy mode", "event loop", "call stack", "call site",
  "prototype chain", "garbage collector", "deep copy", "shallow copy",
  "temporal dead zone", "try/catch", "for...of", "function*",
];

function escapeRegex(entry) {
  return entry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const PROSE_CODE_RUN = new RegExp(
  [
    "`([^`]+)`", // 1: explicit inline code
    '"(?:[^"\\\\]|\\\\.)*"', // quoted string
    // assignment whose value is code-shaped; a plain name needs a trailing ;
    // (before the dotted rule, so "alias.name = \"Ace\"" is one run, not two;
    // an optional var prefix keeps "var x = \"hi\";" one chip; string and
    // object values keep their trailing ;)
    "(?:\\bvar\\s+)?\\b[\\w$]+(?:\\.[\\w$]+)* = (?:\\{[^}]*\\}|\"(?:[^\"\\\\]|\\\\.)*\"(?:\\s*;)?|\\d+|null|undefined|true|false|[\\w$]+(?:\\.[\\w$]+)*(?=\\s*;)\\s*;)",
    // dotted path / element access, optionally called (one nesting level),
    // or a bare call: safeSet("target", 42), whoami(), .next()
    "\\.?[A-Za-z_$][\\w$]*(?:(?:\\.[\\w$]+|\\[[^\\]]*\\])+(?:\\((?:[^()]|\\([^()]*\\))*\\))?|\\((?:[^()]|\\([^()]*\\))*\\))",
    // descriptor keys with a literal value: enumerable: true, done: false
    "\\b(?:enumerable|writable|configurable|value|get|set|done)\\s*:\\s*(?:true|false|\\d+)",
    // multi-word course terms
    "\\b(?:" + PROSE_CODE_PHRASES.map(escapeRegex).join("|") + ")\\b",
    // bare built-ins and course terms
    "\\b(?:" + PROSE_CODE_TERMS.map(escapeRegex).join("|") + ")\\b",
  ].join("|"),
  "gi"
);

export function splitProse(text) {
  const out = [];
  let last = 0;
  PROSE_CODE_RUN.lastIndex = 0;
  for (let m = PROSE_CODE_RUN.exec(text); m !== null; m = PROSE_CODE_RUN.exec(text)) {
    if (m.index > last) out[out.length] = { text: text.slice(last, m.index), code: false };
    out[out.length] = { text: m[1] !== undefined ? m[1] : m[0], code: true };
    last = m.index + m[0].length;
    if (m[0].length === 0) PROSE_CODE_RUN.lastIndex += 1; // safety: never loop
  }
  if (last < text.length) out[out.length] = { text: text.slice(last), code: false };
  return out;
}
