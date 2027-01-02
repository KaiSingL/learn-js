// Answer checks for lesson exercises.
//
// A check is a small harness appended after the learner's code inside the
// same sandbox run. It calls the functions/objects the starter asked for
// with inputs that are not all shown in the starter, then returns a marked
// JSON result as the completion value. The learner's code is still linted
// on its own; this harness is not part of the editor contents.

export const EXERCISE_CHECK_MARKER = "__LEARN_JS_EXERCISE_CHECK__:";

const CHECK_BODIES = {
  1: `
__checkTest("isFalsy recognises every falsy value", function () {
  var values = [false, 0, "", null, undefined, NaN];
  for (var i = 0; i < values.length; i += 1) {
    __checkEqual(isFalsy(values[i]), true, "isFalsy(" + __checkShow(values[i]) + ")");
  }
});
__checkTest("isFalsy rejects truthy lookalikes", function () {
  var values = [true, 1, -1, "0", "false", {}, []];
  for (var i = 0; i < values.length; i += 1) {
    __checkEqual(isFalsy(values[i]), false, "isFalsy(" + __checkShow(values[i]) + ")");
  }
});
__checkTest("isFalsy writes the checks itself", function () {
  __checkAssert(!/\\bBoolean\\s*\\(/.test(__checkCodeOnly), "a built-in truthiness conversion was used");
});
`,
  2: `
__checkTest("build returns three functions with separate captures", function () {
  var fns = build();
  __checkEqual(fns.length, 3, "function count");
  __checkEqual(fns[0](), 0, "first function");
  __checkEqual(fns[1](), 1, "second function");
  __checkEqual(fns[2](), 2, "third function");
  __checkEqual(fns[0](), 0, "first function again");
});
__checkTest("a second build starts again", function () {
  var fns = build();
  __checkEqual(fns[0](), 0, "fresh first function");
  __checkEqual(fns[2](), 2, "fresh third function");
});
`,
  3: `
__checkTest("counter increments and exposes count", function () {
  var c = makeCounter();
  __checkEqual(typeof c, "function", "returned value");
  __checkEqual(c(), 1, "first call");
  __checkEqual(c(), 2, "second call");
  __checkEqual(c.count, 2, "count property");
});
__checkTest("count really lives on the function object", function () {
  var c = makeCounter();
  c();
  c.count = 100;
  __checkEqual(c(), 101, "call after changing count");
  var fresh = makeCounter();
  __checkEqual(fresh(), 1, "independent counter");
});
`,
  4: `
__checkTest("myBind fixes this and preset arguments", function () {
  function greet(greeting, punct) {
    return greeting + " " + this.name + punct;
  }
  var helloKai = myBind(greet, { name: "Kai" }, "Hello");
  __checkEqual(helloKai("!"), "Hello Kai!", "preset plus later argument");
  __checkEqual(helloKai("?"), "Hello Kai?", "bound function can be reused");
});
__checkTest("myBind forwards every later argument", function () {
  function join(a, b, c) {
    return this.prefix + a + b + c;
  }
  var bound = myBind(join, { prefix: ">" }, "a");
  __checkEqual(bound("b", "c"), ">abc", "all arguments");
});
__checkTest("myBind does not call the built-in bind", function () {
  __checkAssert(!/\\.bind\\s*\\(/.test(__checkCodeOnly), "built-in bind was used");
});
`,
  5: `
__checkTest("Cat stores the name and meow uses it", function () {
  var tom = new Cat("Tom");
  var ada = new Cat("Ada");
  __checkEqual(tom.name, "Tom", "stored name");
  __checkEqual(tom.meow(), "Tom says meow", "Tom meow");
  __checkEqual(ada.meow(), "Ada says meow", "Ada meow");
});
__checkTest("meow is shared on Cat.prototype", function () {
  var tom = new Cat("Tom");
  __checkEqual(tom.hasOwnProperty("meow"), false, "meow is not an own property");
  __checkEqual(Cat.prototype.hasOwnProperty("meow"), true, "meow is on the prototype");
  __checkEqual(Object.getPrototypeOf(tom), Cat.prototype, "instance prototype");
});
`,
  6: `
__checkTest("Object.keys sees name and age", function () {
  __checkDeepEqual(Object.keys(person), ["name", "age"], "visible keys");
});
__checkTest("age was defined as enumerable", function () {
  var descriptor = Object.getOwnPropertyDescriptor(person, "age");
  __checkAssert(!!descriptor, "age descriptor exists");
  __checkEqual(descriptor.enumerable, true, "age enumerable");
  __checkAssert(/Object\\.defineProperty\\s*\\(/.test(__checkCodeOnly), "Object.defineProperty was not used");
});
`,
  7: `
__checkTest("classify recognises strict equality", function () {
  __checkEqual(classify(5, 5), "strict", "same number");
  __checkEqual(classify("x", "x"), "strict", "same string");
  var obj = {};
  __checkEqual(classify(obj, obj), "strict", "same object");
});
__checkTest("classify recognises loose-only equality", function () {
  __checkEqual(classify(5, "5"), "loose", "number and string");
  __checkEqual(classify(null, undefined), "loose", "null and undefined");
  __checkEqual(classify(0, false), "loose", "zero and false");
});
__checkTest("classify rejects unequal pairs", function () {
  __checkEqual(classify(5, 6), "none", "different numbers");
  __checkEqual(classify(null, 0), "none", "null and zero");
  __checkEqual(classify({}, {}), "none", "different objects");
});
`,
  8: `
__checkTest("map passes value, index and array", function () {
  var input = [10, 20, 30];
  var seen = [];
  var out = map(input, function (value, index, array) {
    seen[seen.length] = [value, index, array === input];
    return value + index;
  });
  __checkDeepEqual(out, [10, 21, 32], "mapped values");
  __checkDeepEqual(seen, [[10, 0, true], [20, 1, true], [30, 2, true]], "callback arguments");
});
__checkTest("filter keeps matching values", function () {
  __checkDeepEqual(
    filter([1, 2, 3, 4], function (value, index) { return value + index > 4; }),
    [3, 4],
    "filtered values"
  );
});
__checkTest("reduce folds from the initial value", function () {
  __checkEqual(
    reduce([1, 2, 3], function (acc, value) { return acc + value; }, 10),
    16,
    "sum with initial value"
  );
  __checkEqual(
    reduce([], function (acc, value) { return acc + value; }, 7),
    7,
    "empty array returns initial value"
  );
});
__checkTest("the built-in higher-order methods are not called", function () {
  __checkAssert(!/\\.(map|filter|reduce)\\s*\\(/.test(__checkCodeOnly), "a built-in array method was used");
});
`,
  9: `
__checkTest("safeSet returns the assigned value", function () {
  __checkEqual(safeSet(42), 42, "returned value");
  __checkEqual(safeSet("ok"), "ok", "second value");
});
__checkTest("the demo assigns the returned value to a declared variable", function () {
  var shown = typeof target !== "undefined" ? target : typeof result !== "undefined" ? result : undefined;
  __checkEqual(shown, 42, "demo value");
});
__checkTest("the undeclared assignment really throws and creates no global", function () {
  __checkAssert(/undeclaredTargetAttempt\\s*=/.test(__checkCodeOnly), "no assignment to undeclaredTargetAttempt was found");
  delete globalThis.undeclaredTargetAttempt;
  __checkEqual(attemptUndeclaredAssignment(), "ReferenceError", "caught error name");
  __checkEqual(globalThis.undeclaredTargetAttempt, undefined, "global property");
});
__checkTest("strict mode is switched on", function () {
  __checkAssert(/['"]use strict['"]/.test(__checkSource), "'use strict' was not found");
});
`,
  10: `
__checkTest("the predicted order is A, C, B", function () {
  var lines = __checkSource.split("\\n");
  var predicted = [];
  for (var i = 0; i < lines.length; i += 1) {
    var match = lines[i].match(/^\\s*\\/\\/\\s*[123]\\.\\s*([ABC])\\b/);
    if (match) predicted[predicted.length] = match[1];
  }
  __checkDeepEqual(predicted, ["A", "C", "B"], "predicted order in the comments");
});
__checkTest("the timer callback runs after the synchronous logs", function () {
  return __checkWait(30).then(function () {
    __checkDeepEqual(__checkLogs.slice(0, 3), ["A", "C", "B"], "actual output order");
  });
});
`,
  11: `
__checkTest("divide returns normal results", function () {
  __checkEqual(divide(10, 2), 5, "10 / 2");
  __checkEqual(safeDivide(9, 3), 3, "safeDivide(9, 3)");
});
__checkTest("divide throws the custom error for zero", function () {
  var caught = null;
  try {
    divide(10, 0);
  } catch (err) {
    caught = err;
  }
  __checkAssert(!!caught, "divide(10, 0) did not throw");
  __checkAssert(caught instanceof DivideByZeroError, "error is not a DivideByZeroError");
  __checkAssert(caught instanceof Error, "error does not inherit from Error");
  __checkEqual(caught.name, "DivideByZeroError", "error name");
  __checkAssert(typeof caught.message === "string" && caught.message.length > 0, "error message is missing");
});
__checkTest("safeDivide logs the custom error and returns null", function () {
  __checkLogs.length = 0;
  __checkEqual(safeDivide(10, 0), null, "safeDivide result");
  __checkEqual(__checkLogs.length, 1, "log count");
  __checkAssert(/^DivideByZeroError: .+/.test(__checkLogs[0]), "log line was " + __checkShow(__checkLogs[0]));
});
`,
  12: `
__checkTest("promisify resolves with the callback value", function () {
  var readPromise = promisify(read);
  return readPromise("theme").then(function (value) {
    __checkEqual(value, "theme=on", "resolved value");
  });
});
__checkTest("promisify rejects with the callback error", function () {
  var readPromise = promisify(read);
  return readPromise("missing").then(
    function () {
      throw new Error("expected rejection, but the promise resolved");
    },
    function (err) {
      __checkEqual(err.message, "not found", "rejection message");
    }
  );
});
__checkTest("promisify forwards multiple arguments", function () {
  function add(a, b, callback) {
    setTimeout(function () { callback(null, a + b); }, 5);
  }
  return promisify(add)(2, 3).then(function (value) {
    __checkEqual(value, 5, "sum");
  });
});
`,
  13: `
__checkTest("the chain was rewritten with async and await", function () {
  __checkAssert(/\\basync\\s+function\\s+[A-Za-z_$]/.test(__checkCodeOnly), "no async function was found");
  var awaits = __checkCodeOnly.match(/\\bawait\\b/g) || [];
  __checkAssert(awaits.length >= 2, "expected at least two awaits, found " + awaits.length);
});
__checkTest("the output order is unchanged", function () {
  return __checkWait(100).then(function () {
    __checkDeepEqual(
      __checkLogs.slice(0, 3),
      ["one done", "two done", "chain finished"],
      "output order"
    );
  });
});
`,
  14: `
__checkTest("makeThree yields 0, 1, 2 then done", function () {
  var it = makeThree();
  __checkDeepEqual(it.next(), { value: 0, done: false }, "first next");
  __checkDeepEqual(it.next(), { value: 1, done: false }, "second next");
  __checkDeepEqual(it.next(), { value: 2, done: false }, "third next");
  __checkDeepEqual(it.next(), { value: undefined, done: true }, "fourth next");
  __checkDeepEqual(it.next(), { value: undefined, done: true }, "next after done");
});
__checkTest("each makeThree iterator has its own position", function () {
  var a = makeThree();
  var b = makeThree();
  a.next();
  a.next();
  __checkDeepEqual(b.next(), { value: 0, done: false }, "fresh iterator");
  __checkDeepEqual(a.next(), { value: 2, done: false }, "first iterator continues");
});
__checkTest("the iterator is hand-written, not a generator", function () {
  __checkAssert(!/function\\s*\\*/.test(__checkCodeOnly), "function* was used");
  __checkAssert(!/\\byield\\b/.test(__checkCodeOnly), "yield was used");
});
`,
  15: `
__checkTest("once listener runs exactly once with its arguments", function () {
  var ee = new EventEmitter();
  var calls = [];
  ee.once("ready", function (a, b) {
    calls[calls.length] = [a, b, this === ee];
  });
  ee.emit("ready", 1, "x");
  ee.emit("ready", 2, "y");
  __checkDeepEqual(calls, [[1, "x", true]], "listener calls");
});
__checkTest("once removes its wrapper after firing", function () {
  var ee = new EventEmitter();
  ee.once("ready", function () {});
  ee.emit("ready");
  __checkEqual(ee.events.ready.length, 0, "remaining listeners");
});
__checkTest("once does not remove ordinary listeners", function () {
  var ee = new EventEmitter();
  var count = 0;
  ee.on("tick", function () { count += 1; });
  ee.once("tick", function () { count += 10; });
  ee.emit("tick");
  ee.emit("tick");
  __checkEqual(count, 12, "ordinary listener twice plus once listener once");
});
`,
  16: `
__checkTest("deepCopy returns primitives as-is", function () {
  __checkEqual(deepCopy(42), 42, "number");
  __checkEqual(deepCopy("x"), "x", "string");
  __checkEqual(deepCopy(null), null, "null");
  __checkEqual(deepCopy(undefined), undefined, "undefined");
});
__checkTest("deepCopy disconnects nested objects and arrays", function () {
  var original = { a: 1, b: { c: 2 }, list: [{ d: 3 }] };
  var clone = deepCopy(original);
  __checkDeepEqual(clone, original, "copied shape");
  __checkAssert(clone !== original, "top-level object was not copied");
  __checkAssert(clone.b !== original.b, "nested object was not copied");
  __checkAssert(clone.list !== original.list, "array was not copied");
  __checkAssert(clone.list[0] !== original.list[0], "object in array was not copied");
  clone.b.c = 99;
  clone.list[0].d = 99;
  __checkEqual(original.b.c, 2, "original nested object changed");
  __checkEqual(original.list[0].d, 3, "original array item changed");
});
__checkTest("deepCopy does not use structuredClone or spread", function () {
  __checkAssert(!/structuredClone\\s*\\(/.test(__checkCodeOnly), "structuredClone was used");
  __checkAssert(!/\\.\\.\\./.test(__checkCodeOnly), "spread syntax was used");
});
`,
};

const CHECK_PRELUDE = `
var __checkResults = [];
var __checkTests = [];
var __checkLogs = [];
var __checkOriginalLog = console.log;
var __checkCodeOnly = __checkSource
  .replace(/\\/\\*[\\s\\S]*?\\*\\//g, "")
  .replace(/\\/\\/.*$/gm, "")
  .replace(/'(?:\\\\.|[^'\\\\])*'|"(?:\\\\.|[^"\\\\])*"/g, '""');
console.log = function () {
  __checkLogs[__checkLogs.length] = Array.prototype.slice.call(arguments).join(" ");
  return __checkOriginalLog.apply(console, arguments);
};
function __checkShow(value) {
  if (value === undefined) return "undefined";
  if (typeof value === "number" && value !== value) return "NaN";
  try {
    var text = JSON.stringify(value);
    return text === undefined ? String(value) : text;
  } catch (err) {
    return String(value);
  }
}
function __checkAssert(condition, message) {
  if (!condition) throw new Error(message);
}
function __checkEqual(actual, expected, label) {
  if (actual !== expected) {
    throw new Error(label + ": expected " + __checkShow(expected) + ", got " + __checkShow(actual));
  }
}
function __checkDeepEqual(actual, expected, label) {
  var actualText = JSON.stringify(actual);
  var expectedText = JSON.stringify(expected);
  if (actualText !== expectedText) {
    throw new Error(label + ": expected " + expectedText + ", got " + actualText);
  }
}
function __checkWait(ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms); });
}
function __checkTest(name, fn) {
  __checkTests[__checkTests.length] = { name: name, fn: fn };
}
`;

const CHECK_RUNNER = `
var __checkChain = Promise.resolve();
for (var __checkIndex = 0; __checkIndex < __checkTests.length; __checkIndex += 1) {
  (function (test) {
    __checkChain = __checkChain.then(function () {
      return Promise.resolve()
        .then(test.fn)
        .then(
          function () {
            __checkResults[__checkResults.length] = { name: test.name, pass: true, detail: "" };
          },
          function (err) {
            __checkResults[__checkResults.length] = {
              name: test.name,
              pass: false,
              detail: err && err.message ? err.message : String(err)
            };
          }
        );
    });
  })(__checkTests[__checkIndex]);
}
return __checkChain.then(function () {
  console.log = __checkOriginalLog;
  return ${JSON.stringify(EXERCISE_CHECK_MARKER)} + JSON.stringify(__checkResults);
});
`;

export function getExerciseCheck(lessonId) {
  const body = CHECK_BODIES[Number(lessonId)];
  if (!body) return null;
  return { lessonId: Number(lessonId), body };
}

export function buildExerciseCheckCode(code, lessonId) {
  const check = getExerciseCheck(lessonId);
  if (!check) return code;
  return (
    "(function () {\n" +
    "var __checkSource = " +
    JSON.stringify(code) +
    ";\n" +
    CHECK_PRELUDE +
    "\n" +
    code +
    "\n;\n" +
    check.body +
    CHECK_RUNNER +
    "\n})();"
  );
}

export function parseExerciseCheckResult(payload) {
  if (typeof payload !== "string") return null;
  let text = payload.trim();
  // The sandbox formats a returned string with quotes (formatValue depth 1),
  // so the marker arrives JSON-escaped inside a quoted string. Unquote first.
  if (text.charAt(0) === '"') {
    try {
      const unquoted = JSON.parse(text);
      if (typeof unquoted === "string") text = unquoted;
    } catch (err) {
      // Fall through and try the raw payload.
    }
  }
  const index = text.indexOf(EXERCISE_CHECK_MARKER);
  if (index === -1) return null;
  try {
    const results = JSON.parse(text.slice(index + EXERCISE_CHECK_MARKER.length));
    if (!Array.isArray(results)) return null;
    return results.filter(function (result) {
      return result && typeof result.name === "string" && typeof result.pass === "boolean";
    });
  } catch (err) {
    return null;
  }
}
