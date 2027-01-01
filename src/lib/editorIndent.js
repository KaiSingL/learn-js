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

// Tab indents inside the editor, so Escape is the way back out. It
// moves focus to the next tabbable element after the editor (the
// previous one with Shift), continuing the page tab order from where
// the editor sits instead of blurring to the body and restarting Tab
// from the top of the page. Blur is only the fallback when there is
// nowhere to continue to.
export function focusAfterEditor(editor, backwards) {
  const doc = editor && editor.ownerDocument;
  if (!doc || !doc.querySelectorAll) return false;
  const found = doc.querySelectorAll(
    'a[href], button:not([disabled]), input:not([disabled]), ' +
      'select:not([disabled]), textarea:not([disabled]), ' +
      '[tabindex]:not([tabindex="-1"])'
  );
  const focusable = [];
  for (let i = 0; i < found.length; i += 1) {
    const element = found[i];
    if (element.disabled) continue;
    if (typeof element.tabIndex === "number" && element.tabIndex < 0) continue;
    if (element.getClientRects && element.getClientRects().length === 0) continue;
    focusable.push(element);
  }
  const index = focusable.indexOf(editor);
  if (index === -1) return false;
  const target = backwards ? focusable[index - 1] : focusable[index + 1];
  if (!target) return false;
  target.focus();
  return true;
}

export function applyEditorKey(event, code, setCode) {
  const editor = event.currentTarget;
  if (event.key === "Escape") {
    event.preventDefault();
    if (!focusAfterEditor(editor, event.shiftKey)) editor.blur();
    return true;
  }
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
