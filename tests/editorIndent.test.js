import { describe, expect, test } from "bun:test";
import { editorKeyEdit } from "../src/lib/editorIndent.js";

describe("editor indentation", function () {
  test("Enter keeps the current indentation", function () {
    const code = "function run() {\n  count = 1;";
    const edit = editorKeyEdit(code, code.length, code.length, "Enter", false);
    expect(edit.value).toBe(code + "\n  ");
    expect(edit.selectionStart).toBe(edit.value.length);
  });

  test("Enter after an opener adds one level", function () {
    const code = "if (ready) {";
    const edit = editorKeyEdit(code, code.length, code.length, "Enter", false);
    expect(edit.value).toBe("if (ready) {\n  ");
  });

  test("Enter between brackets creates an indented middle line", function () {
    const code = "  if (ready) {}";
    const cursor = code.indexOf("}");
    const edit = editorKeyEdit(code, cursor, cursor, "Enter", false);
    expect(edit.value).toBe("  if (ready) {\n    \n  }");
    expect(edit.value.slice(0, edit.selectionStart)).toBe("  if (ready) {\n    ");
  });

  test("typing a closer on an indented blank line dedents it", function () {
    const code = "if (ready) {\n    ";
    const edit = editorKeyEdit(code, code.length, code.length, "}", false);
    expect(edit.value).toBe("if (ready) {\n  }");
    expect(edit.selectionStart).toBe(edit.value.length);
  });

  test("Tab and Shift+Tab indent and outdent selected lines", function () {
    const code = "one\ntwo";
    const indented = editorKeyEdit(code, 0, code.length, "Tab", false);
    expect(indented.value).toBe("  one\n  two");
    const outdented = editorKeyEdit(indented.value, 0, indented.value.length, "Tab", true);
    expect(outdented.value).toBe(code);
  });
});
