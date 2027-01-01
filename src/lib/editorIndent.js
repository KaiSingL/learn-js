// Indentation assistance for the plain textarea code editors.
// Returns null when the browser default key behavior should run.

const INDENT = "  ";
const OPENERS = "{[(";
const CLOSERS = "}])";

function lineStart(code, index) {
  return code.lastIndexOf("\n", index - 1) + 1;
}

function indentationOf(line) {
  const match = /^[ \t]*/.exec(line);
  return match ? match[0] : "";
}

export function editorKeyEdit(code, start, end, key, shiftKey) {
  if (key === "Enter" && start === end) {
    const from = lineStart(code, start);
    const beforeCursor = code.slice(from, start);
    const indent = indentationOf(beforeCursor);
    const trimmedBefore = beforeCursor.trimEnd();
    const lastChar = trimmedBefore[trimmedBefore.length - 1];
    const nextChar = code[start];

    if (OPENERS.includes(lastChar) && CLOSERS.includes(nextChar)) {
      const innerIndent = indent + INDENT;
      const insert = "\n" + innerIndent + "\n" + indent;
      return {
        value: code.slice(0, start) + insert + code.slice(end),
        selectionStart: start + 1 + innerIndent.length,
        selectionEnd: start + 1 + innerIndent.length,
      };
    }

    const nextIndent = OPENERS.includes(lastChar) ? indent + INDENT : indent;
    const insert = "\n" + nextIndent;
    return {
      value: code.slice(0, start) + insert + code.slice(end),
      selectionStart: start + insert.length,
      selectionEnd: start + insert.length,
    };
  }

  if (CLOSERS.includes(key) && start === end && !shiftKey) {
    const from = lineStart(code, start);
    const beforeCursor = code.slice(from, start);
    if (/^[ ]+$/.test(beforeCursor) && beforeCursor.length >= INDENT.length) {
      const remove = Math.min(INDENT.length, beforeCursor.length);
      const value = code.slice(0, start - remove) + key + code.slice(end);
      return {
        value,
        selectionStart: start - remove + 1,
        selectionEnd: start - remove + 1,
      };
    }
    return null;
  }

  if (key !== "Tab") return null;

  const selected = code.slice(start, end);
  if (!selected.includes("\n") && !shiftKey) {
    return {
      value: code.slice(0, start) + INDENT + code.slice(end),
      selectionStart: start + INDENT.length,
      selectionEnd: start + INDENT.length,
    };
  }

  const from = lineStart(code, start);
  const blockEnd = end > start && code[end - 1] === "\n" ? end - 1 : end;
  const block = code.slice(from, blockEnd);
  const lines = block.split("\n");
  let firstLineDelta = 0;
  let totalDelta = 0;
  const nextLines = lines.map(function (line, index) {
    if (!shiftKey) {
      if (index === 0) firstLineDelta = INDENT.length;
      totalDelta += INDENT.length;
      return INDENT + line;
    }
    const remove = line.startsWith(INDENT) ? INDENT.length : line.startsWith(" ") || line.startsWith("\t") ? 1 : 0;
    if (index === 0) firstLineDelta = -remove;
    totalDelta -= remove;
    return line.slice(remove);
  });

  return {
    value: code.slice(0, from) + nextLines.join("\n") + code.slice(blockEnd),
    selectionStart: Math.max(from, start + firstLineDelta),
    selectionEnd: Math.max(from, end + totalDelta),
  };
}

export function applyEditorKey(event, code, setCode) {
  const editor = event.currentTarget;
  const edit = editorKeyEdit(
    code,
    editor.selectionStart,
    editor.selectionEnd,
    event.key,
    event.shiftKey
  );
  if (!edit) return false;
  event.preventDefault();
  setCode(edit.value);
  window.requestAnimationFrame(function () {
    editor.selectionStart = edit.selectionStart;
    editor.selectionEnd = edit.selectionEnd;
  });
  return true;
}
