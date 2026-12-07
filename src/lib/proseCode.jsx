import { splitProse } from "./proseCode.js";

// Renders lesson prose with code-looking fragments in the mono font. The
// fragments get a subtle token-tinted chip (bg-line over whatever surface
// the prose sits on) and inherit size and color from the paragraph, so the
// readability ladder keeps working (code elements are excluded from the
// ladder and inherit the paragraph's stepped size).
export function Prose({ text }) {
  const runs = splitProse(text);
  const hasCode = runs.some(function (run) {
    return run.code;
  });
  if (!hasCode) return text;
  return runs.map(function (run, index) {
    if (!run.code) return run.text;
    return (
      <code key={index} className="mono rounded-[3px] bg-line/50 px-1">
        {run.text}
      </code>
    );
  });
}
