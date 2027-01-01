import { describe, expect, test } from "bun:test";
import { LESSONS } from "../src/data/lessons.js";
import { CHEATSHEET } from "../src/data/cheatsheet.js";
import { CHECK_RULE } from "../src/data/rules.js";
import { PROJECT_STEPS } from "../src/data/project.js";
import { splitProse } from "../src/lib/proseCode.js";

// Every prose surface the Prose component renders. When a new field joins
// the course data, add it here so the splitter is gated against real text.
function allProseFields() {
  const fields = [];
  for (const lesson of LESSONS) {
    if (lesson.intro) fields.push(lesson.intro);
    if (lesson.goal) fields.push(lesson.goal);
    if (lesson.realTalk) fields.push(lesson.realTalk);
    if (lesson.exercise) fields.push(lesson.exercise);
    for (const concept of lesson.concepts || []) {
      fields.push(concept.heading);
      fields.push(concept.text);
      if (concept.check) {
        fields.push(concept.check.q, concept.check.why);
        fields.push(...concept.check.options);
      }
    }
    for (const quiz of lesson.quiz || []) {
      fields.push(quiz.q, quiz.why);
      fields.push(...quiz.options);
    }
    for (const solution of lesson.solutions || []) fields.push(solution.note);
  }
  for (const row of CHEATSHEET) {
    fields.push(row.why);
    if (row.defaults) fields.push(row.defaults);
  }
  fields.push(CHECK_RULE);
  for (const step of PROJECT_STEPS) {
    fields.push(step.goal, step.note);
  }
  return fields;
}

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

  test("prose with = as its subject chips the operator", function () {
    expect(codes("When = cannot find the name anywhere, it does not fail")).toEqual(["="]);
    expect(codes("And = never copies an object")).toEqual(["="]);
    expect(codes("what does = actually copy")).toEqual(["="]);
  });

  test("bare built-ins and course terms become code; return stays plain", function () {
    expect(codes("typeof null returns \"object\"")).toEqual(["typeof", "null", "\"object\""]);
    expect(codes("var never left the function")).toEqual(["var"]);
    expect(codes("leaves this without a home")).toEqual(["this"]);
    expect(codes("The binding machine is this lesson's machine")).toEqual([]);
    expect(codes("which is exactly why this is dangerous")).toEqual([]);
    expect(codes("this is decided by the call site")).toEqual(["this", "call site"]);
    expect(codes("an arrow has no this of its own")).toEqual(["this"]);
    expect(codes("A promise is an object with a state machine inside")).toEqual(["promise"]);
    expect(codes("then returns a new promise, so calls chain")).toEqual([
      "then",
      "new",
      "promise",
    ]); // sentence-start lowercase then is the method name
    expect(codes("found on the prototype, shared by every instance")).toEqual(["prototype"]);
    expect(codes("TypeError in strict mode")).toEqual(["TypeError", "strict mode"]);
    expect(codes("queued for when the event loop frees the call stack")).toEqual([
      "event loop",
      "call stack",
    ]);
    expect(codes("early return is the exit")).toEqual([]);
  });

  test("bare then chips only in method contexts", function () {
    expect(
      codes("If a then callback returns a promise, the waiting job goes to the next then.")
    ).toEqual(["then", "callback", "promise", "then"]);
    expect(codes("catch is then with only a failure handler")).toEqual(["catch", "then"]);
    expect(codes("What does then return?")).toEqual(["then"]);
    expect(codes("the second then polls the first promise")).toEqual([
      "then",
      "promise",
    ]);
    expect(codes("Use callbacks first, then raw Promises")).toEqual([]);
    expect(codes("the constructor property is then repaired")).toEqual([]);
    expect(codes("yielding 0, 1, 2 then done")).toEqual([]);
    expect(codes("Then borrow a method from another object")).toEqual([]);
  });

  test("await chips everywhere; async ships without false chips", function () {
    expect(codes("await p can only appear inside an async function")).toEqual([
      "await",
    ]);
    expect(codes("Writing async before function changes one thing")).toEqual([]);
    expect(codes("Rewrite the chain as one async function with two awaits")).toEqual([]);
    expect(codes("async wraps returns, await queues the rest of the function")).toEqual([
      "await",
    ]);
    expect(codes("await is then with a pause")).toEqual(["await", "then"]);
    expect(codes("Await the result")).toEqual([]); // capitalized English stays plain
  });

  test("course terms chip at sentence start", function () {
    expect(codes("Prototype methods are shared")).toEqual(["Prototype"]);
    expect(codes("Hoisting is the visible part")).toEqual(["Hoisting"]);
  });

  test("sentence-start English This stays plain; capitalized terms still chip", function () {
    expect(codes("This is how sequential async steps are built without sugar")).toEqual([]);
    expect(codes("Strict mode hands back undefined instead")).toEqual(["Strict mode", "undefined"]);
    expect(codes("Promise is an object with a state machine inside")).toEqual(["Promise"]);
    expect(codes("Finally, the chain settles")).toEqual([]);
    expect(codes("returns a NEW promise")).toEqual(["promise"]); // prose emphasis NEW stays plain
  });

  test("explicit backtick markup wins and backticks are removed", function () {
    expect(splitProse("the `Person.call` trick")).toEqual([
      { text: "the ", code: false },
      { text: "Person.call", code: true },
      { text: " trick", code: false },
    ]);
  });

  test("standalone equality and assignment operators chip as code", function () {
    expect(codes("var gives a name, = gives it a value")).toEqual(["var", "="]);
    expect(codes("what does = actually copy")).toEqual(["="]);
    expect(codes("check === null and value !== value")).toEqual(["=== null", "!=="]);
    expect(codes("Loose == coerces, strict === does not")).toEqual(["==", "==="]);
  });

  test("plain text passes through as one run", function () {
    expect(splitProse("nothing here at all")).toEqual([
      { text: "nothing here at all", code: false },
    ]);
  });

  test("every real prose field round-trips exactly", function () {
    const fields = allProseFields();
    expect(fields.length).toBeGreaterThan(400);
    for (const field of fields) {
      const rebuilt = splitProse(field)
        .map(function (run) {
          return run.text;
        })
        .join("");
      expect(rebuilt).toBe(field);
    }
  });

  test("no real prose field produces a runaway chip", function () {
    // A chip longer than this means an unpaired quote or backtick swallowed
    // prose. The longest legitimate chip in the course data is ~105 chars
    // (the full defineProperty call in L6's intro).
    let longest = "";
    for (const field of allProseFields()) {
      for (const run of splitProse(field)) {
        if (run.code && run.text.length > longest.length) longest = run.text;
      }
    }
    expect(longest.length).toBeLessThanOrEqual(160);
  });
});
