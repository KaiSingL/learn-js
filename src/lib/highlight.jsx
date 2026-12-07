import { tokenize } from "./tokenize.js";

// Renders tokenized code as React spans. The tokenizer is shared with the
// linter, so highlighting and rule positions can never disagree.
//
// Capital letters are additionally wrapped in .u-cap runs. The class is inert
// by default; CSS underlines it only when the app root carries .read-upper
// (the "Underline capitals" reading-aid toggle), so the DOM never changes
// when the toggle flips — only a class on the root does.

function isUpper(ch) {
  return ch >= "A" && ch <= "Z";
}

// Splits text into consecutive runs of upper / not-upper characters.
// Shared with proseCode.jsx so the reading-aid underline covers inline chips too.
export function upperRuns(text) {
  const runs = [];
  let current = "";
  let currentUp = null;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const up = isUpper(ch);
    if (currentUp === null || up === currentUp) {
      current += ch;
      currentUp = up;
    } else {
      runs[runs.length] = { text: current, up: currentUp };
      current = ch;
      currentUp = up;
    }
  }
  if (current !== "") runs[runs.length] = { text: current, up: currentUp === true };
  return runs;
}

function renderPart(part) {
  const runs = upperRuns(part.text);
  if (runs.length === 1 && runs[0].up === false) {
    if (part.className === null) return part.text;
    return <span key={part.key} className={part.className}>{part.text}</span>;
  }

  const out = [];
  for (let i = 0; i < runs.length; i += 1) {
    const run = runs[i];
    if (part.className === null && run.up === false) {
      out[out.length] = run.text;
      continue;
    }
    const cls =
      (part.className ? part.className + (run.up ? " " : "") : "") + (run.up ? "u-cap" : "");
    out[out.length] = (
      <span key={part.key + "-" + i} className={cls}>
        {run.text}
      </span>
    );
  }
  return out;
}

export function highlight(code) {
  const tokens = tokenize(code);
  const parts = [];
  let prev = null;

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    let className = null;

    if (token.type === "keyword") className = "tok-key";
    else if (token.type === "string" || token.type === "template" || token.type === "regex") {
      className = "tok-str";
    } else if (token.type === "number") className = "tok-num";
    else if (token.type === "comment") className = "tok-com";
    else if (token.type === "punct") className = "tok-punc";
    else if (token.type === "ident") {
      if (prev && prev.value === "function") className = "tok-fn";
      else if (prev && prev.value === ".") className = "tok-prop";
    }

    parts[parts.length] = {
      text: token.value,
      className,
      key: i,
    };

    if (token.type !== "space" && token.type !== "comment") prev = token;
  }

  const out = [];
  for (let i = 0; i < parts.length; i += 1) {
    const rendered = renderPart(parts[i]);
    if (Array.isArray(rendered)) {
      for (let j = 0; j < rendered.length; j += 1) out[out.length] = rendered[j];
    } else {
      out[out.length] = rendered;
    }
  }
  return out;
}
