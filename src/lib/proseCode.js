// Splits lesson prose into plain and code runs, so components can render
// code-looking fragments in the mono font. Heuristic by design — no parsing:
// a run qualifies when it is an explicit `backtick` span (data markup wins),
// a quoted string, a dotted path or call, a bare built-in keyword, or an
// assignment whose value is code-shaped.
//
// Known limits, accepted on purpose:
//   - an assignment to a plain name needs a trailing ; ("var alias = rex;"
//     matches, "does = actually copy" stays plain prose),
//   - arithmetic right-hand sides ("i = i + 1") stay plain,
//   - "this", "return" and other overloading English words are not keywords.

export const PROSE_CODE_RUN = new RegExp(
  [
    "`([^`]+)`", // 1: explicit inline code
    '"(?:[^"\\\\]|\\\\.)*"', // quoted string
    // assignment whose value is code-shaped; a plain name needs a trailing ;
    // (before the dotted rule, so "alias.name = \"Ace\"" is one run, not two)
    "\\b[\\w$]+(?:\\.[\\w$]+)* = (?:\\{[^}]*\\}|\"(?:[^\"\\\\]|\\\\.)*\"|\\d+|null|undefined|true|false|[\\w$]+(?:\\.[\\w$]+)*(?=\\s*;)\\s*;)",
    // dotted path / element access, optionally called (one nesting level),
    // or a bare call: safeSet("target", 42), whoami()
    "\\b[A-Za-z_$][\\w$]*(?:(?:\\.[\\w$]+|\\[[^\\]]*\\])+(?:\\((?:[^()]|\\([^()]*\\))*\\))?|\\((?:[^()]|\\([^()]*\\))*\\))",
    // bare built-ins that never read as English words
    "\\b(?:var|typeof|undefined|null|true|false|new|delete|globalThis)\\b",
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
