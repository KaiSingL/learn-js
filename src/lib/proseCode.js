// Splits lesson prose into plain and code runs, so components can render
// code-looking fragments in the mono font. Heuristic by design — no parsing:
// a run qualifies when it is an explicit `backtick` span (data markup wins),
// a quoted string, a dotted path or call, a bare built-in keyword or course
// term, a multi-word course term, or an assignment whose value is
// code-shaped.
//
// Term matching: the first letter may be capitalized so sentence-start term
// mentions still chip ("Strict mode hands back...", "Promise is an object"),
// EXCEPT for words in LOWERCASE_ONLY whose capitalized form is ordinary
// English ("This is how sequential steps...", "Let the engine...", "Finally,
// the chain settles").
//
// Known limits, accepted on purpose:
//   - an assignment to a plain name needs a trailing ; ("var alias = rex;"
//     matches as one run, while a standalone operator chips by itself),
//   - arithmetic right-hand sides ("i = i + 1") stay plain,
//   - "return" is not a term: "early return" reads as English,
//   - "then" chips in method contexts only: ".then(" and "then(...)" via the
//     dotted/call rules, and bare "then" after a determiner/verb that takes
//     the method name ("a then callback", "the next then", "What does then
//     return?") or sentence-initial lowercase ("then returns..."). English
//     narration ("first, then...", "Then build...") stays plain.

// Words that chip only in exact lowercase. Their capitalized form is prose:
// "This" (demonstrative), "new"/"let"/"catch"/"finally" at sentence starts,
// "true"/"false" as answers, "delete" as the English verb.
export const PROSE_CODE_LOWERCASE_ONLY = [
  "this", "new", "let", "catch", "finally", "true", "false", "null",
  "undefined", "delete", "var", "typeof", "yield", "instanceof", "getter",
  "setter", "await",
];

// Course vocabulary that is always rendered as code. Single words first,
// then phrases; extend both lists when a new term joins the course.
// Entries may contain regex metacharacters (function*, for...of) — the
// builder escapes them.
export const PROSE_CODE_TERMS = [
  "var", "let", "const", "typeof", "undefined", "null", "true", "false",
  "new", "delete", "globalThis", "window", "NaN", "TypeError",
  "ReferenceError", "SyntaxError", "setTimeout", "Symbol", "arguments",
  "promise", "prototype", "closure", "hoisting", "TDZ", "IIFE",
  "generator", "iterator", "executor", "microtask", "accumulator",
  "callback", "catch", "finally", "instanceof", "yield", "getter", "setter",
  "pending", "fulfilled", "rejected", "settled", "coercion", "await",
];

export const PROSE_CODE_PHRASES = [
  "strict mode", "sloppy mode", "event loop", "call stack", "call site",
  "prototype chain", "garbage collector", "deep copy", "shallow copy",
  "temporal dead zone", "try/catch", "for...of", "function*",
];

function escapeRegex(entry) {
  return entry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// A lowercase first letter becomes [xX]; anything else stays exact.
function termPattern(entry) {
  const escaped = escapeRegex(entry);
  if (PROSE_CODE_LOWERCASE_ONLY.indexOf(entry) !== -1) return escaped;
  const first = escaped[0];
  if (first < "a" || first > "z") return escaped;
  return "[" + first + first.toUpperCase() + "]" + escaped.slice(1);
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
    // equality operators, optionally with a literal operand, and standalone
    // assignment/arrow operators mentioned as operators themselves
    "(?:===|!==|==|!=)\\s*(?:null|undefined|true|false)|===|!==|==|!=|=>|(?<=\\s)=(?=\\s)",
    // descriptor keys with a literal value: enumerable: true, done: false
    "\\b(?:enumerable|writable|configurable|value|get|set|done)\\s*:\\s*(?:true|false|\\d+)",
    // bare "then" only in method contexts, never as English narration:
    // sentence-initial lowercase ("then returns a new promise"), after a
    // determiner/verb that takes the method name ("a then callback", "the
    // next then", "the second then", "When then is called", "What does then
    // return?", "awaits then callbacks", "built on then", "in then",
    // "from then"), and "catch is then with ...". Comma/"and then"/
    // "Then build..." stay plain.
    "(?:(?<=^|[.!?]\\s)then\\b|(?<=\\b(?:[Aa]|an|next|second|[Ww]hen|does|awaits|on|from|in)\\s)then\\b|(?<=\\bis\\s)then(?=\\s+with\\b))",
    // bare this only in code contexts, never as an English determiner:
    // "this lesson" and "this is dangerous" stay plain, while "own this",
    // "sets this", "this inside" and "this is decided" chip
    "(?:\\bthis(?=\\.|,|\\)|;|:|\\s+(?:is decided|inside|without|locked|first|or arguments)\\b)|(?<=\\b(?:own|a|the|keeps|sets|capture|lexical|different|whose|no|becomes|leaves|supplies|borrow)\\s)this\\b|(?<=\\b(?:method|site)'s\\s)this\\b)",
    // multi-word course terms
    "\\b(?:" + PROSE_CODE_PHRASES.map(termPattern).join("|") + ")\\b",
    // bare built-ins and course terms
    "\\b(?:" + PROSE_CODE_TERMS.map(termPattern).join("|") + ")\\b",
  ].join("|"),
  "g"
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
