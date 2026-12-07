import { describe, expect, test } from "bun:test";
import { splitProse } from "../src/lib/proseCode.js";

function codes(text) {
  return splitProse(text)
    .filter(function (run) {
      return run.code;
    })
    .map(function (run) {
      return run.text;
    });
}

function plain(text) {
  return splitProse(text)
    .filter(function (run) {
      return !run.code;
    })
    .map(function (run) {
      return run.text;
    })
    .join("");
}

describe("splitProse", function () {
  test("round-trips: code runs plus plain runs reproduce the input", function () {
    const samples = [
      "Person.call(this, name) is what super(name) runs.",
      "When = cannot find the name anywhere, it does not fail.",
      'assigning "use strict" at the top',
      "greetign = {} (misspelled) runs without complaint",
      "plain sentence about nothing at all",
    ];
    for (const s of samples) {
      expect(
        splitProse(s)
          .map(function (run) {
            return run.text;
          })
          .join("")
      ).toBe(s);
    }
  });

  test("dotted paths and calls become code", function () {
    expect(codes("Person.call(this, name) lands name on the instance")).toEqual([
      "Person.call(this, name)",
    ]);
    expect(codes("Object.keys lists enumerable own properties")).toEqual(["Object.keys"]);
    expect(codes("JSON.parse(JSON.stringify) is not a deep copy")).toEqual([
      "JSON.parse(JSON.stringify)",
      "deep copy",
    ]);
    expect(codes("safeSet(\"target\", 42) returns 42")).toEqual(['safeSet("target", 42)']);
    expect(codes("arr[copy.length] grows")).toEqual(["arr[copy.length]"]);
  });

  test("quoted strings become code", function () {
    expect(codes('"use strict" at the top of a file')).toEqual(['"use strict"']);
  });

  test("assignments with code-shaped values become code", function () {
    expect(codes("greetign = {} (misspelled) runs")).toEqual(["greetign = {}"]);
    expect(codes("y = 10 creates a global")).toEqual(["y = 10"]);
    expect(codes("alias.name = \"Ace\"; What is rex.name?")).toEqual([
      "alias.name = \"Ace\";",
      "rex.name",
    ]);
  });

  test("an assignment to a plain name needs the trailing semicolon", function () {
    expect(codes("var alias = rex; alias.name = \"Ace\"")).toEqual([
      "var alias = rex;",
      "alias.name = \"Ace\"",
    ]);
  });

  test("a var-prefixed assignment with a string value is one chip", function () {
    expect(codes("var x = \"hi\"; nothing else")).toEqual(["var x = \"hi\";"]);
  });

  test("a leading dot stays attached to the chain", function () {
    expect(codes("advances it, and .next() moves both")).toEqual([".next()"]);
  });

  test("descriptor keys chip together with their literal value", function () {
    expect(codes("with enumerable: true, Object.keys lists it")).toEqual([
      "enumerable: true",
      "Object.keys",
    ]);
    expect(codes("the rule: true wisdom")).toEqual(["true"]); // bare keyword
  });

  test("prose with = as its subject stays plain", function () {
    expect(codes("When = cannot find the name anywhere, it does not fail")).toEqual([]);
    expect(codes("And = never copies an object")).toEqual([]);
    expect(codes("what does = actually copy")).toEqual([]);
  });

  test("bare built-ins and course terms become code; return stays plain", function () {
    expect(codes("typeof null returns \"object\"")).toEqual(["typeof", "null", "\"object\""]);
    expect(codes("var never left the function")).toEqual(["var"]);
    expect(codes("leaves this without a home")).toEqual(["this"]);
    expect(codes("A promise is an object with a state machine inside")).toEqual(["promise"]);
    expect(codes("then returns a new promise, so calls chain")).toEqual([
      "then",
      "new",
      "promise",
    ]);
    expect(codes("found on the prototype, shared by every instance")).toEqual(["prototype"]);
    expect(codes("TypeError in strict mode")).toEqual(["TypeError", "strict mode"]);
    expect(codes("queued for when the event loop frees the call stack")).toEqual([
      "event loop",
      "call stack",
    ]);
    expect(codes("early return is the exit")).toEqual([]);
  });

  test("matching is case-insensitive, so sentence-start This is mono too", function () {
    expect(codes("This sharing should already feel familiar")).toEqual(["This"]);
  });

  test("explicit backtick markup wins and backticks are removed", function () {
    expect(splitProse("the `Person.call` trick")).toEqual([
      { text: "the ", code: false },
      { text: "Person.call", code: true },
      { text: " trick", code: false },
    ]);
  });

  test("plain text passes through as one run", function () {
    expect(splitProse("nothing here at all")).toEqual([
      { text: "nothing here at all", code: false },
    ]);
  });
});
