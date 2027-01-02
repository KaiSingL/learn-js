// The lessons. Code fields are plain strings so they can be linted,
// highlighted, copied and loaded into the playground without transformation.
//
// Each lesson teaches through short interleaved segments ("concepts"):
//   intro       , 1-3 sentences that frame the lesson's one big idea
//   concepts[]  , one idea each: heading, short text, a purpose line that
//                  says where to look, and a small self-contained snippet
//   check       , optional inline prediction question on a concept
//   tests       , quiz items name the concept heading they draw from, so
//                  every question is answerable from taught content only
//
// Every lesson follows this shape; lesson 1 is the reference example.

export const LESSONS = [
  {
    id: 1,
    title: "Variables, Types & Reference vs Value",
    goal: "Understand primitives vs objects, reference equality, typeof, explicit undefined checks, and accidental globals.",
    tier: 0,
    sugarReplaces: "let and const",
    intro:
      "A variable is a name bound to a value. Primitives, numbers, strings, booleans, null, undefined, are carried by the binding itself. Objects and arrays are reached through a reference. Every surprise in this course traces back to two questions: what does = actually copy, the value, or the reference, and where does the binding live, this function, or the global object? Syntax is the small part; these two questions are the lesson.",
    sugarPreview: {
      text: "In everyday code let declares a binding you plan to reassign and const declares one you will not re-point, and the lesson below takes apart what assignment copies for primitives versus objects.",
      code: `let itemsInCart = 1;
itemsInCart = 2;
const cartOwner = { name: "Ada" };
cartOwner.name = "Grace";
console.log(itemsInCart); // -> 2
console.log(cartOwner.name); // -> Grace, const locked the cartOwner binding, not the object contents`,
    },
    concepts: [
      {
        heading: "var gives a name, = gives it a value",
        text: "var declares a name; = stores a value under that name. The name is not the value, it points at whatever was last assigned, and re-assignment simply re-points it.",
        purpose: "Watch the same name hold two values, one after the other.",
        code: `var age = 25;
console.log(age); // -> 25

age = 26;
console.log(age); // -> 26, the same name, a new value

age = "twenty-six";
console.log(age); // -> twenty-six, a var binding can hold any type`,
      },
      {
        heading: "= copies the value for primitives",
        text: "When the right side is a primitive, = stores a copy of that value under the new name. Two names, two independent boxes: changing one never touches the other. For now, === means same primitive value or same object reference with no conversion, and !== means not equal with no conversion; lesson 7 teaches the full equality rules, including why NaN is not equal to itself.",
        purpose: "Watch that re-pointing b never changes a.",
        code: `var a = 5;
var b = a; // copies the value 5 into a second box
b = 10;    // rewrites only b's box

console.log(a); // -> 5, a is untouched
console.log(b); // -> 10

var text = "hi";
var copy = text;
copy = "bye";
console.log(text); // -> hi, strings behave the same way`,
        diagram: "value",
        diagramTitle: "Primitive copy: two independent boxes",
        diagramCaption: "b = a copied the value 5 into b's own box. Re-pointing b to 10 rewrites only b; a still holds 5.",
        diagramLabels: ["a holds 5", "b = a copies 5", "b = 10 changes only b"],
        check: {
          q: "var x = \"hi\"; var y = x; y = \"bye\"; What is x?",
          options: ["\"hi\"", "\"bye\"", "undefined", "NaN"],
          answer: 0,
          why: "Strings are primitives. = copied the value, so y is an independent copy, re-pointing y never touches x.",
        },
      },
      {
        heading: "= copies the reference for objects and arrays",
        text: "When the right side is an object or array, = does not copy the object, it copies the reference: the address where the object lives. Both names then point at the same object, so a change through either name is visible through both. One array fact is needed for the last lines: an array has a built-in length property counting its elements, so lettersAlias[lettersAlias.length] writes at the first empty index and appends. Lesson 8 builds arrays from that rule.",
        purpose: "Watch one object change through its alias, and the original see it.",
        code: `var user = { name: "Lydia" };
var alias = user; // copies the reference, the address, not the object

alias.name = "Changed";
console.log(user.name);      // -> Changed, one object, changed through either name
console.log(alias === user); // -> true, still one object behind two names

var letters = ["a", "b"];
var lettersAlias = letters; // arrays are objects: the same rule applies
lettersAlias[lettersAlias.length] = "c"; // length is 2, so this appends at index 2
console.log(letters); // -> ["a", "b", "c"], the original array grew too`,
        diagram: "reference",
        diagramTitle: "Reference copy: two names, one object",
        diagramCaption: "alias = user copied the reference, not the object. Writing alias.name changes the one shared object, so user.name reads Changed too.",
        diagramLabels: ["user", "alias = user", "one shared object: name Changed"],
        check: {
          q: "var obj = { n: 1 }; var alias = obj; alias.n = 7; What is obj.n?",
          options: ["1", "7", "undefined", "null"],
          answer: 1,
          why: "= copied the reference, so obj and alias are two names for one object. Setting alias.n changed that one object, and obj sees it.",
        },
      },
      {
        heading: "=== on objects compares references, not contents",
        text: "=== on primitives compares values. On objects it compares references: two separately created objects are never equal, even when every property matches. Same reference, equal; different references, not equal, contents are irrelevant. (=== itself is lesson 7's subject; here it only needs to mean \"no conversion\".)",
        purpose: "Watch identical contents fail === while a shared reference passes.",
        code: `var obj1 = { x: 1 };
var obj2 = { x: 1 };

console.log(obj1 === obj2);     // -> false, two objects, two references
console.log(obj1.x === obj2.x); // -> true, the values inside DO compare by value

var alias = obj1;
console.log(alias === obj1);    // -> true, the same single reference`,
      },
      {
        heading: "The sugar you'll meet: let and const",
        sugarMap: [
          { sugar: "let newCount = 1; newCount = 2;", real: "var newCount = 1; newCount = 2; with block scope added in lesson 2" },
          { sugar: "const box = { count: 1 }; box.count = 2;", real: "a binding that cannot be re-pointed; the object contents can still change" },
        ],
        text: "Modern code declares names with let and const instead of var. Use let when = may later give the name a different value. Use const when = may not give the name a different value. const does not freeze an object: if the name reaches an object, properties inside that object may still change. Lesson 2 teaches the scope and reading rules for let and const.",
        purpose: "Compare var, let and const: which names may receive a different value, and what const still allows inside an object.",
        codeSugar: `var oldCount = 1;
oldCount = 2; // var: reassign allowed

let newCount = 1;
newCount = 2; // let: reassign allowed

const limit = 3;
// limit = 4; // TypeError: const binding cannot be re-pointed

const box = { count: 1 };
box.count = 2; // object contents can still change

console.log(oldCount, newCount, limit, box.count);
// -> 2 2 3 2`,
        code: `var oldCount = 1;
oldCount = 2; // var binding re-pointed

var newCount = 1;
newCount = 2; // let uses the same reassignable binding idea

var limit = 3;
// var cannot enforce const's no-reassign rule

var box = { count: 1 };
box.count = 2; // = copied the reference, so the object changes

console.log(oldCount, newCount, limit, box.count);
// -> 2 2 3 2`,
        check: {
          q: "You meet const user = { name: \"Ada\" }; user.name = \"Grace\"; in real code. Does it throw?",
          options: ["No, const locks the binding, not the object it references","Yes, const makes the object immutable","Yes, name is a reserved property","No, but name stays Ada"],
          answer: 0,
          why: "const prevents re-pointing the name. The object behind the reference is still an ordinary mutable object, exactly as this lesson's reference model says.",
        },
      },
      {
        heading: "typeof reads the type: with one famous bug",
        text: "typeof is the built-in way to ask what kind of value a name holds. undefined, shown below, is the value of a declared name not assigned yet; the next concept separates it from null. typeof answers correctly for every primitive, but it has one bug from 1995 that cannot be fixed without breaking the web: typeof null returns \"object\".",
        purpose: "Watch typeof answer for every primitive, and lie about null.",
        code: `console.log(typeof 5);         // -> number
console.log(typeof "hello");   // -> string
console.log(typeof true);      // -> boolean
console.log(typeof undefined); // -> undefined
console.log(typeof { x: 1 });  // -> object

console.log(typeof null);      // -> object, the bug. null is not an object`,
        check: {
          q: "What does typeof null return?",
          options: ["\"null\"", "\"object\"", "\"undefined\"", "It throws an error"],
          answer: 1,
          why: "A historical bug: typeof null is \"object\". null is still a primitive, so test for it with === null, never with typeof.",
        },
      },
      {
        heading: "undefined and null are two kinds of nothing",
        text: "undefined means \"never assigned\", a declared name with no value yet. null means \"intentionally empty\", a value you set on purpose. One vocabulary pair before the exercise spends it: six values count as false in an if test, false, 0, the empty string, null, undefined and NaN; those are the falsy values. Every other value is truthy, and truthiness is that yes-or-no reading. They are different values, so check each with ===, never with truthiness alone: 0, \"\" and false are real values too.",
        purpose: "Watch the explicit === checks separate the two kinds of nothing.",
        code: `var missing;
if (missing === undefined) {
  console.log("missing was never assigned"); // -> missing was never assigned
}

var empty = null;
if (empty === null) {
  console.log("empty is intentionally nothing"); // -> empty is intentionally nothing
}

if (empty !== undefined) {
  console.log("null and undefined are different values"); // -> null and undefined are different values
}`,
      },
      {
        heading: "NaN is the number that is not equal to itself",
        text: "NaN is what a failed number operation produces, like 0 / 0. Its type is still \"number\". It is the only value in JavaScript that is not equal to itself, so the reliable test is value !== value, not-equal, compared with no conversion; the full equality rules are lesson 7's subject.",
        purpose: "Watch NaN fail every equality check, even against itself.",
        code: `var nanResult = 0 / 0;
console.log(nanResult);            // -> NaN
console.log(typeof nanResult);     // -> number, NaN is a number type

console.log(nanResult === NaN);    // -> false
console.log(nanResult === nanResult); // -> false, the only value unequal to itself

if (nanResult !== nanResult) {
  console.log("this branch only runs for NaN"); // -> this branch only runs for NaN
}`,
      },
      {
        heading: "There is always a global object",
        text: "The global object is not something your code creates: the engine builds it before the first line runs, and it lives for the entire run of the program. It is the widest scope there is, the last stop when a name is not found anywhere else. Loose assignments land on it as properties, and every function in the program shares this one object. In a browser page it is called window, in a worker self, globalThis is the one name that works everywhere.",
        purpose: "Watch one object that already exists, holds loose names, and is reachable from any function.",
        code: `// The global object is there before your first line runs,
// and it stays for the whole run of the program.
console.log(typeof globalThis); // -> object

// Names without a home land on it, as properties:
score = 10; // no var, loose assignment
console.log(globalThis.score); // -> 10

// Every function in the program shares this one object:
function readScore() {
  return globalThis.score; // no passing, no import, it is just there
}
console.log(readScore()); // -> 10`,
        check: {
          q: "Where does the global object come from?",
          options: [
            "The engine creates it before your code runs, and it lives for the whole program",
            "Your code creates it the first time it assigns without var",
            "Each function call creates a fresh one",
            "It exists only in browsers, as window",
          ],
          answer: 0,
          why: "The global object is built before the first line runs, loose names land on it because it is already there. window and self are its per-runtime names; globalThis is the one that works everywhere.",
        },
      },
      {
        heading: "= without var creates a global",
        text: "Names live in scopes, and assignment never creates one. When = cannot find the name anywhere, it does not fail, it drops the name in the widest scope there is: as a property on the global object (globalThis). The code runs without complaint, which is exactly why this is dangerous: a typo becomes a real, working global. This lenient default has a name: sloppy mode. Its opposite, strict mode, is an opt-in stricter set of rules: lesson 9 teaches it in full, including that a bare function call gets this as undefined there.",
        purpose: "Watch bare assignment succeed with no declaration, and see where the name landed.",
        code: `a = 1; // no var anywhere, this still runs
console.log(a); // -> 1

// = never declares. With no name to assign to, the engine
// created one: a is now a property of the global object.
console.log(a === globalThis.a); // -> true, the name landed on the global object

// Under "use strict" the same line fails fast instead:
// ReferenceError: a is not defined (lesson 9 covers the cure)`,
        check: {
          q: "Why does a = 1 work when a was never declared?",
          options: [
            "The engine creates a as a property on the global object, then assigns 1 to it",
            "Primitive values do not need declarations",
            "a is hoisted from a var declaration further down the file",
            "The engine silently inserts var a before the assignment",
          ],
          answer: 0,
          why: "= never declares. In sloppy mode, assigning to a name that exists nowhere resolves to the global object and creates the property there. \"use strict\" turns the same line into a ReferenceError.",
        },
      },
      {
        heading: "var is function-scoped: bare assignment is not",
        text: "var is the opposite of loose assignment: it puts the binding exactly where you wrote it, inside the current function. Nothing outside can see it, even after the function returns. Loose assignment ignores function walls, walks outward, and lands on the global object. Two names written side by side, two completely different homes.",
        purpose: "Watch one name stay inside the function while the other escapes to the top.",
        code: `function run() {
  var inside = "declared with var"; // function-scoped
  leaked = "no var at all";         // no declaration, escapes the function
}

run();
console.log(typeof inside); // -> undefined, var never left the function
console.log(leaked);        // -> no var at all, the bare assignment escaped
console.log(leaked === globalThis.leaked); // -> true, leaked is a global property`,
        diagram: "scope",
        diagramTitle: "var stays in its function; a bare assignment leaks",
        diagramCaption: "var inside never leaves run(). The bare assignment leaked has no declaration, so it escapes to the global object as globalThis.leaked.",
        diagramLabels: ["function scope: var inside", "global object: leaked", "inside is not visible outside"],
        check: {
          q: "After run() finishes, which name is a property of the global object?",
          options: [
            "inside, var bindings are global",
            "leaked, the loose assignment escaped the function",
            "Both names end up on the global object",
            "Neither, both die with the function",
          ],
          answer: 1,
          why: "var scoped inside to the function, outside it, typeof inside is undefined. leaked was never declared, so the assignment dropped it on the global object, where it survives after run() returns.",
        },
      },
      {
        heading: "One global object, three names",
        text: "The object is always the same, only the name changes with where the code runs. globalThis is the ECMAScript standard and exists in every runtime: browsers, Node.js, workers. window is the browser page's name for it, self is the worker name from the earlier concept, and global is Node's name. Each per-runtime name exists only in its own home, window in Node is undefined, and so is global in a browser. Make globalThis your default and the other two stop being surprises: when you meet them in someone else's code, they are just local names for the object you already know.",
        purpose: "Watch the same object answer to globalThis, and window and global stay undefined outside their homes.",
        code: `score = 10;

// globalThis: the standard name, exists in every runtime.
console.log(typeof globalThis); // -> object
console.log(globalThis.score);  // -> 10

// window: the browser name. global: the Node.js name.
// This sandbox is a worker, neither one lives here:
console.log(typeof window); // -> undefined
console.log(typeof global); // -> undefined

// Same object, different local names per runtime:
// browser:  window -> object,  global -> undefined
// Node.js:  global -> object,  window -> undefined`,
        check: {
          q: "Code runs on Node.js and reads window. What is typeof window?",
          options: [
            "undefined, window is the browser's name",
            "The global object, window works in every runtime",
            "The same object as global, they are identical in Node",
            "A permission error",
          ],
          answer: 0,
          why: "window only exists in browsers and global only exists in Node. The one name guaranteed everywhere is globalThis, which is why it is the default choice.",
        },
      },
    ],

    starter: `// Exercise: isFalsy(value)
// Return true only for false, 0, "", null, undefined and NaN.
// Only === comparisons and value !== value are allowed.
// String(value) below only turns each sample into text for printing;
// lesson 7 teaches conversion properly.

function isFalsy(value) {
  // your code here
  return false;
}

var samples = [false, 0, "", null, undefined, NaN, true, 1, "a"];
for (var i = 0; i < samples.length; i = i + 1) {
  console.log(String(samples[i]) + " -> " + isFalsy(samples[i]));
}`,

    exercise:
      "Write isFalsy(v) that returns true only for false, 0, \"\", null, undefined and NaN. Use === and the self-check v !== v. Do not use a built-in truthiness conversion; write the checks yourself.",

    notePrompt: "In your own words: what does = copy for a primitive, and what does it copy for an object? Name one surprise that follows.",
    noteTerms: ["value copy", "reference copy", "typeof", "undefined", "global object"],
    exerciseTask: "Write isFalsy(v) returning true only for false, 0, \"\", null, undefined and NaN.",
    exerciseConstraints: [
      "Use === checks and the self-check v !== v for NaN.",
      "Do not use a built-in truthiness conversion; write the checks yourself.",
    ],
    exerciseDoneWhen: [
      "isFalsy returns true for each of the six falsy values.",
      "isFalsy returns false for values like \"0\", [] and {}.",
    ],
    solutions: [
      {
        title: "The six explicit checks",
        note: "NaN is the only value that is not equal to itself, which makes v !== v the real NaN test.",
        code: `function isFalsy(value) {
  if (value === false) { return true; }
  if (value === 0) { return true; }
  if (value === "") { return true; }
  if (value === null) { return true; }
  if (value === undefined) { return true; }
  if (value !== value) { return true; }
  return false;
}

var samples = [false, 0, "", null, undefined, NaN, true, 1, "a", {}, []];
for (var i = 0; i < samples.length; i = i + 1) {
  console.log(String(samples[i]) + " -> " + isFalsy(samples[i])); // -> false -> true / 0 -> true /  -> true ...
}`,
      },
      {
        title: "A typeof classifier",
        note: "Every special value is checked with === before typeof gets a turn, truthiness would have misclassified 0 and \"\". Array.isArray(value) is the built-in yes/no test for an array, needed because typeof an array is \"object\"; lesson 16 uses it to clone branches.",
        code: `function describe(value) {
  if (value === undefined) { return "undefined"; }
  if (value === null) { return "null"; }
  if (value !== value) { return "NaN"; }
  if (Array.isArray(value)) { return "array"; } // built-in array test
  return typeof value;
}

console.log(describe(undefined)); // -> undefined
console.log(describe(null)); // -> null
console.log(describe(NaN)); // -> NaN
console.log(describe([1, 2])); // -> array
console.log(describe({ name: "Ada" })); // -> object
console.log(describe("hi")); // -> string`,
      },
    ],
    checklist: [
      "Use var for every binding, a = 1 instead creates a global",
      "Check === undefined instead of relying on truthiness",
      "Check === null separately from undefined",
      "Use value !== value to detect NaN",
      "= copies the value for primitives, two independent names",
      "= copies the reference for objects and arrays, two names, one object",
      "Two objects with identical contents are never ===",
    ],
    realTalk:
      "typeof null returning \"object\" is a bug from 1995 that cannot be fixed without breaking the web, every real codebase checks null explicitly. And = never copies an object: it copies the reference. Two names, one object; two objects, never ===.",
    quiz: [
      {
        q: "What does typeof null return?",
        options: ["\"null\"", "\"object\"", "\"undefined\"", "\"number\""],
        answer: 1,
        why: "It returns \"object\" because of a historical bug. null is still a primitive, so check it with === null.",
        tests: "typeof reads the type: with one famous bug",
      },
      {
        q: "Which expression detects NaN?",
        options: ["value === NaN", "typeof value === \"NaN\"", "value !== value", "value === null"],
        answer: 2,
        why: "NaN is the only value not equal to itself, so value !== value is the reliable test.",
        tests: "NaN is the number that is not equal to itself",
      },
      {
        q: "var user = { name: \"Lydia\" }; var alias = user; alias.name = \"Changed\"; What is user.name?",
        options: [
          "\"Lydia\", alias received a copy of the object",
          "\"Changed\", both names reference the same object",
          "undefined, user keeps its original value",
          "A TypeError",
        ],
        answer: 1,
        why: "= with an object copies the reference. user and alias are two names for one object, so a change through either name is visible through both.",
        tests: "= copies the reference for objects and arrays",
      },
      {
        q: "What is { x: 1 } === { x: 1 }?",
        options: [
          "true, the contents match",
          "false, two separately created objects are different references",
          "undefined",
          "A syntax error",
        ],
        answer: 1,
        why: "=== on objects compares references, not contents. Two separately created objects are never strictly equal.",
        tests: "=== on objects compares references, not contents",
      },
      {
        q: "a = 1 runs with no var in sight. What did the engine do?",
        options: [
          "Created a as a property on the global object, then stored 1 in it",
          "Ignored the assignment because a is undeclared",
          "Hoisted var a from somewhere later in the code",
          "Declared a in the nearest function scope instead",
        ],
        answer: 0,
        why: "= never declares. Sloppy mode (the default; lesson 9 names it against \"use strict\") creates a name that exists nowhere as a global property first, then assigns. \"use strict\" makes the same line throw a ReferenceError, that is lesson 9's subject.",
        tests: "= without var creates a global",
      },
      {
        q: "When does the global object come into existence?",
        options: [
          "The engine creates it before your code runs, and it lives for the whole program",
          "Your code creates it the first time it assigns without var",
          "Each function call creates a fresh one",
          "It exists only in browsers, as window",
        ],
        answer: 0,
        why: "The global object is built before the first line runs, loose names land on it because it is already there. window and self are its per-runtime names; globalThis is the one that works everywhere.",
        tests: "There is always a global object",
      },
      {
        q: "Which name for the global object is guaranteed to work in every runtime?",
        options: ["globalThis", "window", "global", "self"],
        answer: 0,
        why: "globalThis is the ECMAScript standard, browsers, Node.js and workers all define it. window is browser-only, global is Node-only, self is the worker-side name.",
        tests: "One global object, three names",
      },
    ],
  },
  {
    id: 2,
    title: "Scope, Hoisting & TDZ",
    goal: "See var hoisting, function scope, the temporal dead zone, and why let throws where var gives undefined.",
    tier: 1,
    sugarReplaces: "const and per-iteration let bindings",
    intro:
      "A binding lives inside the function that declares it, and it exists from the moment the function starts, not from the line where it is written. For var, only functions create that home; blocks do nothing. let draws the same boundary around any block and punishes reads that come too early.",
    sugarPreview: {
      text: "In everyday code const holds the collection while for (let i ...) gives each callback, a stored function called later, its own i to remember. Two spellings to read in the code: scheduledIndex++ adds 1, the short form of scheduledIndex = scheduledIndex + 1, and () => scheduledIndex is an arrow function, the short function spelling lesson 3 maps, here returning scheduledIndex. The lesson below takes apart scope, hoisting and the TDZ underneath.",
      code: `const callbacksToRunLater = [];
for (let scheduledIndex = 0; scheduledIndex < 3; scheduledIndex++) {
  callbacksToRunLater[scheduledIndex] = () => scheduledIndex;
}
console.log(callbacksToRunLater[0]()); // -> 0
console.log(callbacksToRunLater[2]()); // -> 2, each callback kept its own index`,
    },
    concepts: [
      {
        heading: "Only functions create a scope for var",
        text: "if, for and bare blocks wrap lines, but they do not give var a new home. A var declared inside a block belongs to the function around it, so code after the block still sees it. var has exactly one scope level: the function.",
        purpose: "Watch a var declared inside an if remain visible outside it.",
        code: `function chooseItemToBring(weather) {
  if (weather === "rain") {
    var itemToBring = "umbrella";
  }
  return itemToBring; // the if did not contain it
}

console.log(chooseItemToBring("rain")); // -> umbrella
console.log(chooseItemToBring("sun"));  // -> undefined, never assigned this call`,
        check: {
          q: "Where does the var itemToBring inside the if block live?",
          options: ["Inside the if block only","In the chooseItemToBring function's scope","On the global object","In a new scope per condition"],
          answer: 1,
          why: "var ignores blocks. The binding belongs to the function, so it exists on every call, assigned or not (undefined when the if never ran).",
        },
      },
      {
        heading: "Closures keep the binding alive",
        text: "Normally, when a function returns, its local bindings become unreachable and the garbage collector frees that memory. A closure changes the reachability graph: the returned function holds a reference to its birthplace scope, so the collector, which frees only what nothing points at, must keep that scope alive in memory. Every call then resolves count by walking the scope chain: the function's own scope first, then the birthplace scope that stayed alive. The variable is never copied into the function, it is found, live, through that chain. The memory is freed only when every function holding the scope becomes unreachable; only then does the collector finally take it.",
        purpose: "Watch two functions reach the same kept-alive binding, one counts it up, the other resets it.",
        code: `function makeCounter() {
  var count = 0;

  function increment() {
    count = count + 1;
    return count;
  }

  function reset() {
    count = 0;
    return count;
  }

  return [increment, reset];
}

var counterControls = makeCounter();
var increment = counterControls[0];
var reset = counterControls[1];

increment();
increment();
console.log(increment()); // -> 3, the scope is still alive in memory

reset();
console.log(increment()); // -> 1, reset through the other function, same binding`,
        diagram: "closure",
        diagramTitle: "Closure: two doors, one shared count cell",
        diagramCaption: "makeCounter() returned two function objects, increment and reset. Each carries a closure reference to the same kept-alive environment, so both arrows land on the one count cell: increment() three times leaves count = 3, reset() writes count = 0 into that cell, and the next increment() reads it and writes count = 1. There are not two copies of count.",
        diagramLabels: ["increment(): function object, count = count + 1", "reset(): function object, count = 0", "one shared count binding cell: count = 3, then 0, then 1", "both closure references converge on the same cell, not two copies"],
        check: {
          q: "reset() changed count to 0, why does increment() see that change?",
          options: ["Both functions resolve the same kept-alive scope binding","reset redefined increment","count is a global variable","The functions share a copy of count"],
          answer: 0,
          why: "increment and reset both reference makeCounter's scope, the one the GC kept alive. Resetting through one function is visible through the other: one binding, two doors.",
        },
      },
      {
        heading: "One var in a loop is one shared binding",
        text: "The loop's var is created once, not once per iteration. Every function created inside the loop closes over that same binding, so when the callbacks finally run, they all read the value the loop finished with: 3.",
        purpose: "Watch three functions all report the same number.",
        code: `function build() {
  var callbacks = [];
  for (var i = 0; i < 3; i = i + 1) {
    callbacks[callbacks.length] = function () {
      return i;
    };
  }
  return callbacks;
}

var callbacks = build();
console.log(callbacks[0]()); // -> 3
console.log(callbacks[1]()); // -> 3, the same binding, read after the loop
console.log(callbacks[2]()); // -> 3`,
        diagram: "loop-var",
        diagramTitle: "One var i shared by every callback",
        diagramCaption: "The loop created three callbacks but only one i binding. By the time they are called the loop has left i at 3, so all three return 3.",
        diagramLabels: ["callback 1", "callback 2", "callback 3", "one var i binding: final value 3"],
      },
      {
        heading: "An IIFE gives each callback its own binding",
        text: "An immediately invoked function expression (IIFE) runs once per iteration, and each run creates a fresh binding holding that iteration's value. Hand i to the IIFE as capturedIndex, and every callback closes over its own capturedIndex instead of the shared i.",
        purpose: "Watch three callbacks each keep the number from their own iteration.",
        code: `function build() {
  var callbacks = [];
  for (var i = 0; i < 3; i = i + 1) {
    callbacks[callbacks.length] = (function (capturedIndex) {
      return function () {
        return capturedIndex; // each callback owns this capturedIndex
      };
    })(i);
  }
  return callbacks;
}

var callbacks = build();
console.log(callbacks[0](), callbacks[1](), callbacks[2]()); // -> 0 1 2`,
        diagram: "iife",
        diagramTitle: "IIFE: each callback captures its own capturedIndex",
        diagramCaption: "Each IIFE call creates a separate capturedIndex binding for one callback, so the three callbacks return 0, 1 and 2.",
        diagramLabels: ["callback 1: capturedIndex = 0", "callback 2: capturedIndex = 1", "callback 3: capturedIndex = 2"],
        check: {
          q: "What makes the IIFE version print 0 1 2 instead of 3 3 3?",
          options: ["The IIFE copies i into a fresh capturedIndex binding per iteration","The loop runs slower, giving the callbacks time","capturedIndex is a reference to i, resolved at call time","The returned function is called immediately"],
          answer: 0,
          why: "Each IIFE call creates a new capturedIndex holding that iteration's value. The callbacks close over their own capturedIndex instead of the single shared i.",
        },
      },
      {
        heading: "The sugar you'll meet: const and for (let i)",
        sugarMap: [
          { sugar: "for (let i = 0; i < limit; i++)", real: "an IIFE per iteration capturing its own copy of i" },
          { sugar: "const callbacks = [];", real: "var callbacks = []; with reassignment of the binding forbidden" },
        ],
        text: "const is let with the re-pointing removed: same block scope, same TDZ, but the binding cannot be assigned again. And for (let i = 0; ...) gives every iteration its own i binding automatically, the fresh-binding-per-iteration the IIFE built by hand earlier in this lesson. i++ is i = i + 1 and () => i is the arrow spelling from Sugar first. When a loop with let prints 0 1 2 from callbacks, that is the IIFE capture, spelled into the loop.",
        purpose: "Watch the IIFE capture do by hand what for (let i) does automatically.",
        codeSugar: `const limit = 3;
const callbacks = [];
for (let i = 0; i < limit; i++) {
  callbacks[i] = () => i;
}
console.log(callbacks[0](), callbacks[1](), callbacks[2]()); // -> 0 1 2`,
        code: `var limit = 3;
var callbacks = [];
for (var i = 0; i < limit; i = i + 1) {
  (function (capturedIndex) {
    callbacks[callbacks.length] = function () { return capturedIndex; };
  })(i);
}
console.log(callbacks[0](), callbacks[1](), callbacks[2]()); // -> 0 1 2`,
        check: {
          q: "Callbacks created in for (let i = 0; i < 3; i++) each print their own i. Why?",
          options: ["let makes a fresh binding per iteration, the IIFE capture, built into the loop","let copies the callbacks","The loop finishes before the callbacks are created","i is a const"],
          answer: 0,
          why: "Each iteration gets its own i binding, so each callback closes over a different one. That is exactly what passing i into an IIFE achieved by hand.",
        },
      },
      {
        heading: "A hoisted var exists before its line",
        text: "var is registered when the function starts, before any line runs. Reading the name that early does not fail: it yields undefined, the default state of a declared-but-unassigned binding. Only the assignment waits for its line.",
        purpose: "Watch a name answer before its own line has run.",
        code: `function demo() {
  console.log(early); // -> undefined, the binding already exists
  var early = 99;
  console.log(early); // -> 99, the assignment happened here
}

demo();`,
        check: {
          q: "var x = 5 runs. What did the binding for x do before the assignment line?",
          options: ["Nothing, the binding was created by the assignment","It already existed, holding undefined","It held 5 from a previous line","It threw a ReferenceError"],
          answer: 1,
          why: "var bindings are created at function entry. Assignment is a separate step that waits for its line, before that, the binding reads as undefined.",
        },
      },
      {
        heading: "let is block-scoped and throws in the TDZ",
        text: "let draws its scope around any block, and from the start of that block until the declaration line, the binding sits in the temporal dead zone (TDZ): temporal because the zone is a span of time, block start to the declaration line, not a region of code; dead because the binding already exists yet nothing can touch it. Reading a name inside the zone throws a ReferenceError instead of giving undefined. That is the real difference between var and let: when the binding exists, and what an early read does.",
        purpose: "Watch let work after its line, and note the two commented lines that would throw.",
        code: `function demo() {
  // console.log(later); // ReferenceError: Cannot access 'later' before initialization
  let later = 99;
  console.log(later); // -> 99

  {
    let inner = "block only";
    console.log(inner); // -> block only
  }
  // console.log(inner); // ReferenceError: inner is not defined
}

demo();`,
      },
    ],

    starter: `// Exercise: fix the loop so each function keeps its own number.
// Right now all three print 3.

function build() {
  var funcs = [];
  for (var i = 0; i < 3; i = i + 1) {
    funcs[i] = function () {
      return i;
    };
  }
  return funcs;
}

var fns = build();
console.log(fns[0]());
console.log(fns[1]());
console.log(fns[2]());`,

    exercise:
      "Fix the classic for(var i) closure bug without let: create three functions that each return their own number. Capture the value with an IIFE.",

    notePrompt: "Explain why three callbacks in a var loop all read 3, and what an IIFE changes about the binding each callback captures.",

    noteTerms: ["closure", "shared binding", "IIFE", "hoisting", "TDZ"],

    exerciseTask: "Fix the classic for(var i) closure bug: create three functions that each return their own number.",

    exerciseConstraints: [

      "Do not use let.",

      "Capture the value with an IIFE.",

    ],

    exerciseDoneWhen: [

      "The three functions return 0, 1 and 2.",

      "Each function keeps its own captured binding after the loop.",

    ],

    solutions: [
      {
        title: "The IIFE capture",
        note: "Each call to the IIFE creates a fresh j binding. The returned function closes over that binding, not over i.",
        code: `function build() {
  var funcs = [];
  for (var i = 0; i < 3; i = i + 1) {
    funcs[i] = (function (j) {
      return function () { return j; };
    })(i);
  }
  return funcs;
}

var fns = build();
console.log(fns[0]()); // -> 0
console.log(fns[1]()); // -> 1
console.log(fns[2]()); // -> 2`,
      },
      {
        title: "A private counter with get and inc",
        note: "count is not a property of the returned object. The only way in is through the functions that closed over it.",
        code: `function makeCounter() {
  var count = 0;
  return {
    inc: function () {
      count = count + 1;
      return count;
    },
    get: function () { return count; }
  };
}

var a = makeCounter();
var b = makeCounter();
console.log(a.inc(), a.inc(), b.inc(), a.get()); // -> 1 2 1 2
console.log(typeof a.count); // -> undefined`,
      },
    ],
    checklist: [
      "Remember var hoists as undefined",
      "Only functions create a new scope for var; let and const are block-scoped",
      "Use an IIFE to capture a loop value",
      "let throws in the temporal dead zone before its line",
      "Closures keep live bindings, not copies",
    ],
    realTalk:
      "Hoisting is not the engine moving your code around. At function entry the engine creates every var binding in the scope's binding list, called the environment record, before the first line runs. let does not hoist in the same way, it stays in the TDZ until its line executes.",
    quiz: [
      {
        q: "What is a hoisted var before its assignment?",
        options: ["null", "undefined", "A ReferenceError", "The previous value"],
        answer: 1,
        why: "The binding exists from function entry but has not been assigned, so it reads as undefined.",
        tests: "A hoisted var exists before its line",
      },
      {
        q: "What happens when you read let before its line?",
        options: ["undefined", "null", "A ReferenceError (TDZ)", "The previous value"],
        answer: 2,
        why: "let lives in the temporal dead zone from the start of its block until the declaration runs.",
        tests: "let is block-scoped and throws in the TDZ",
      },
      {
        q: "Which construct creates a new variable scope with var?",
        options: ["An if block", "A for loop", "A function call", "A return statement"],
        answer: 2,
        why: "With var, only a function creates a scope. Blocks do not.",
        tests: "Only functions create a scope for var",
      },
      {
        q: "function warm() { heat = 40; } runs in sloppy mode. Where does heat end up?",
        options: [
          "On the global object, warm never declared it",
          "Inside warm's scope",
          "On window only in browsers",
          "Nowhere, the assignment fails",
        ],
        answer: 0,
        why: "No var, no function binding: the assignment walks out of warm and creates heat on the global object. Combines lesson 1's implicit global with lesson 2's scoping.",
        tests: "= without var creates a global",
      },
      {
        q: "Two closures come from two separate makeCounter() calls. After the calls below, what does the last line log?",
        code: [
          "function makeCounter() {",
          "  var count = 0;",
          "  return function () {",
          "    count = count + 1;",
          "    return count;",
          "  };",
          "}",
          "",
          "var first = makeCounter();",
          "var second = makeCounter();",
          "",
          "first();",
          "first();",
          "console.log(second()); // ?",
        ].join("\n"),
        options: ["1", "3", "undefined", "NaN"],
        answer: 0,
        why: "Each makeCounter() call created a fresh count binding. first's two calls only add to the first scope's count; second reads its own count, still 0, so the last call logs 1. Numbers are primitives: = copies the value, and nothing shares a binding, value copying plus separate bindings.",
        tests: "= copies the value for primitives",
      },
      {
        q: "Why does count survive after makeCounter returns?",
        options: [
          "The returned function still references the scope, so the garbage collector cannot collect it",
          "count was copied into the function's body",
          "count moved to the global object",
          "The engine never frees memory",
        ],
        answer: 0,
        why: "The GC frees only unreachable memory. The returned function references its birthplace scope, so count stays reachable, and every call finds it through the scope chain.",
        tests: "Closures keep the binding alive",
      },
    ],
  },
  {
    id: 3,
    title: "Functions Are Objects + arguments",
    goal: "A function is a callable object with properties, arguments and return semantics.",
    tier: 0,
    sugarReplaces: "arrow functions, rest parameters, default parameters",
    intro:
      "A function is an object with one extra ability: it can be called. The object half explains why functions can carry properties, live in variables and travel as values, everything { a: 1 } does too. The callable half explains the (), and why every real function carries an arguments object holding the values that actually arrived.",
    sugarPreview: {
      text: "In everyday code arrow functions, rest parameters and default parameters shorten function writing, and the lesson below takes apart the function object and arguments they replace.",
      code: `const doublePrice = (priceToDouble) => priceToDouble * 2;
function totalPrices(...pricesToAdd) {
  let runningTotal = 0;
  for (let index = 0; index < pricesToAdd.length; index = index + 1) {
    runningTotal = runningTotal + pricesToAdd[index];
  }
  return runningTotal;
}
function greetCustomer(customerName = "friend") {
  return "hi " + customerName;
}
console.log(doublePrice(21)); // -> 42
console.log(totalPrices(10, 20, 12)); // -> 42
console.log(greetCustomer()); // -> hi friend`,
    },
    concepts: [
      {
        heading: "A function is a callable object",
        text: "Two words first: a parameter is a name declared in a function definition, and an argument is a value passed in a call. In function add(a, b), a and b are parameters; in add(2, 3), 2 and 3 are arguments filling them. typeof answers \"function\" for callable objects, and being an object means a function can carry properties. Some are built in: at function birth the engine gives it a length property counting parameters declared before the first default or rest parameter. A property nobody created reads as undefined.",
        purpose: "Watch parameters a and b receive arguments 2 and 3, and a built-in property exist before the call.",
        code: `function add(a, b) {
  return a + b;
}

console.log(typeof add); // -> function, callable, and still an object
console.log(add.length); // -> 2, built in: two declared parameters
console.log(add.missingProperty); // -> undefined, nobody created this property
console.log(add(2, 3)); // -> 5, arguments 2 and 3 filled parameters a and b

add.description = "adds two numbers"; // you can attach your own property too
console.log(add.description); // -> adds two numbers`,
      },
      {
        heading: "arguments holds the actual values passed",
        text: "Every real function call creates an arguments object holding the argument values that actually arrived, whether or not they match the parameter list. joinArguments declares zero parameters, yet the call below passes three arguments, and the extra arguments are not lost: they are right there in arguments. Do not mix up the two lengths: arguments.length counts argument values received in this call; the function object's built-in length, from the previous concept, counts parameters declared when the function was defined.",
        purpose: "Watch zero declared parameters receive three passed arguments through arguments.",
        code: `function joinArguments() {
  var joinedText = "";
  for (var i = 0; i < arguments.length; i = i + 1) {
    joinedText = joinedText + arguments[i] + " ";
  }
  return joinedText;
}

console.log(joinArguments("a", "b", "c")); // -> a b c
console.log(joinArguments.length); // -> 0, built in: zero declared parameters`,
      },
      {
        heading: "arguments is array-like, not an Array",
        text: "One more word before it is spent: a method is a function stored as a property of an object, normally called through that object, as in speaker.speak(). Array methods such as push and map (lesson 8) are functions stored on one shared object every array looks to; lesson 8 names that object. arguments has length and numeric indexes, which makes it array-like, but it is not an Array and does not look to that shared object, so none of the array methods hang off it. The conversion this lesson needs is an ordinary loop: allocate a new array and append each indexed value from arguments.",
        purpose: "Watch a loop collect arguments into a true array.",
        code: `function argumentsToArray() {
  var collectedArray = [];
  for (var i = 0; i < arguments.length; i = i + 1) {
    collectedArray[collectedArray.length] = arguments[i];
  }
  return collectedArray;
}

var collectedArray = argumentsToArray("x", "y");
console.log(collectedArray.length); // -> 2
console.log(collectedArray[1]); // -> y, a real array, not just array-like`,
      },
      {
        heading: "Callability is not a property",
        text: "Which properties does a copy take? own means directly on add itself, and enumerable is a true/false flag for inclusion when properties are listed or copied. So assignment-created description is enumerable, while engine-created length and name are non-enumerable; name holds the function's name, and lesson 6 teaches property flags in full. Object.assign(target, source) is a built-in copy tool that copies the source object's own enumerable properties into the target and returns the target, so description travels, length and name stay behind. Callability is not a property but an internal trait, so typeof the copy says object and calling it throws a TypeError.",
        purpose: "Watch description travel into the new plain object, while length, name and callability stay behind.",
        code: `function add(a, b) {
  return a + b;
}
add.description = "adds two numbers";

console.log(add.length, add.name); // -> 2 add, built-in properties on add
var plainObjectCopy = Object.assign({}, add); // {} is the target, add is the source
console.log(plainObjectCopy.description); // -> adds two numbers, enumerable, so it traveled
console.log(plainObjectCopy.length, plainObjectCopy.name); // -> undefined undefined, non-enumerable, so they stayed
console.log(typeof plainObjectCopy); // -> object, callability did not make the trip`,
        check: {
          q: "var plainObjectCopy = Object.assign({}, add) copies a function's enumerable own properties. What does plainObjectCopy(1, 2) do?",
          options: ["Returns 3, callability was copied with the rest","TypeError, callability is an internal trait, not a property","undefined, the copy lost its body","3, but only the first time"],
          answer: 1,
          why: "Object.assign({}, add) copied add's own enumerable properties into the new plain object: description traveled, while non-enumerable length and name stayed behind. Callability is an internal engine trait, not a property, so no copy operation reaches it and calling plainObjectCopy throws a TypeError.",
        },
      },
      {
        heading: "Same spelling, two storage places: var count and demoCounter.count",
        text: "Lesson 1 wrote a property with object.name = value; here the object before the dot, demoCounter, is the function object from Concept 1. Inside the body, var count declares a binding in that call's scope (lesson 2): every call gets a fresh count, and only code in the body can name it. By contrast, demoCounter.count = 10 declares no variable, and there is no var demoCounter.count form: the assignment creates an ordinary property named count on the demoCounter object if it is missing, so reading demoCounter.count before that line gives undefined, and afterwards the property stays on demoCounter after the call returns, readable and writable by any code that can reach demoCounter.",
        purpose: "Watch the local var count reset to 1 on every call while the demoCounter.count property keeps climbing.",
        code: `function demoCounter() {
  var count = 1;
  demoCounter.count = demoCounter.count + 1;
  return count;
}
console.log(demoCounter.count); // -> undefined, the property does not exist yet
demoCounter.count = 10; // assignment creates the property on the function object
console.log(demoCounter(), demoCounter.count); // -> 1 11, local count is fresh, property climbed
console.log(demoCounter(), demoCounter.count); // -> 1 12, local count reset, property persisted`,
        check: {
          q: "After the code above, demoCounter.count = 100 runs, then console.log(demoCounter(), demoCounter.count) prints what?",
          options: ["1 101, the var resets but the public property persists and increments", "100 101, the var and the property are the same storage", "1 100, the property resets with each call", "undefined 101, the local var hides the property"],
          answer: 0,
          why: "var count is a fresh binding inside each call, so demoCounter() returns 1 again. demoCounter.count is an ordinary public property on the function object: outside code set it to 100, then the body incremented that same property to 101.",
        },
      },
      {
        heading: "State can live on the function object",
        text: "Now use that property as state: makeCounter creates the counter function, writes counter.count = 0 to create and initialise its count property (without that line, the first increment would read undefined), then returns counter. Inside the body it writes counter, the binding declared in makeCounter's scope and kept reachable by closure (lesson 2), not this: that binding reaches the same function object on every call, while this is supplied by how the function is called, so a plain nextCount() call would not make this the counter, and lesson 4 teaches how this is chosen. Because count is an ordinary property, any code that can reach the returned function can read it, and overwrite it.",
        purpose: "Watch a count climb across calls, and survive an outside overwrite.",
        code: `function makeCounter() {
  function counter() {
    counter.count = counter.count + 1;
    return counter.count;
  }
  counter.count = 0;
  return counter;
}

var nextCount = makeCounter();
console.log(nextCount()); // -> 1
console.log(nextCount()); // -> 2
nextCount.count = 100;
console.log(nextCount()); // -> 101, the state is public property, not a secret`,
        check: {
          q: "nextCount.count = 100 runs between two calls. What does the next call return?",
          options: ["3, the internal count is protected","101, count is an ordinary property anyone can change","100, the call resets it","undefined, the function broke"],
          answer: 1,
          why: "Properties on a function are as public as on any object. Nothing hides them, which is why closures (lesson 2) are the privacy mechanism when you need one.",
        },
      },
      {
        heading: "Declarations hoist; expressions do not",
        text: "A function declaration registers the whole function at function entry, so it is callable from the first line. A function expression only hoists the variable, the body arrives when the line runs. Calling the variable before that throws a TypeError.",
        purpose: "Watch the declaration work above its own line, and note the commented expression that would fail.",
        code: `console.log(declared(2, 3)); // -> 5, the whole function hoisted

function declared(a, b) {
  return a + b;
}

// console.log(early(2, 3)); // TypeError: early is not a function
var early = function (a, b) {
  return a * b;
};
console.log(early(2, 3)); // -> 6, callable only after its line`,
        check: {
          q: "var double = function (n) { return n * 2; }, what exists before this line runs?",
          options: ["The whole function","Only the variable double, as undefined","Nothing, expressions do not hoist at all","The function without a name"],
          answer: 1,
          why: "The var binding hoists as undefined; the function body arrives when the line runs. Calling double early throws a TypeError.",
        },
      },
      {
        heading: "The sugar you'll meet: arrow, rest, defaults",
        sugarMap: [
          { sugar: "const double = (n) => n * 2;", real: "var double = function (n) { return n * 2; };" },
          { sugar: "function sum(...nums)", real: "reading the arguments object and copying it into a true array by hand" },
          { sugar: "function greet(name = \"friend\")", real: "if (name === undefined) { name = \"friend\"; } at the top of the body" },
        ],
        text: "Three modern spellings map onto this lesson's machine. An arrow (n) => n * 2 is a function value like function (n) { return n * 2; }, with one real difference lesson 4 names: it has no this or arguments of its own. Rest ...nums collects the actual arguments into a true array, doing the loop-copy conversion for you. A default name = \"friend\" fills the parameter only when the caller passed undefined, exactly like the manual check below.",
        purpose: "Watch the real form do the same three jobs the sugar above spells shorter.",
        codeSugar: `const double = (n) => n * 2;
function sum(...nums) {
  return nums[0] + nums[1] + nums[2];
}
function greet(name = "friend") {
  return "hi " + name;
}
console.log(double(21)); // -> 42
console.log(sum(1, 2, 3)); // -> 6
console.log(greet()); // -> hi friend`,
        code: `var double = function (n) { return n * 2; };
function sum() {
  var nums = []; for (var i = 0; i < arguments.length; i = i + 1) { nums[nums.length] = arguments[i]; }
  return nums[0] + nums[1] + nums[2];
}
function greet(name) {
  if (typeof name === "undefined") { name = "friend"; }
  return "hi " + name;
}
console.log(double(21)); // -> 42
console.log(sum(1, 2, 3)); // -> 6
console.log(greet()); // -> hi friend`,
        check: {
          q: "You meet function total(...nums) { return nums.length; } in real code. What is nums?",
          options: ["A true array of the actual arguments, rest did the loop-copy conversion","The arguments object itself, still array-like","Only the first argument","A string of the arguments joined"],
          answer: 0,
          why: "Rest collects whatever actually arrived into a real array. It is this lesson's arguments plus the loop copy, spelled as one parameter.",
        },
      },
    ],

    starter: `// Exercise: makeCounter
// Return a function that increments its own count property on every call.

function makeCounter() {
  function counter() {
    // your code here
    return 0;
  }
  // set the starting count here
  return counter;
}

var c = makeCounter();
console.log(c());
console.log(c());
console.log(c.count);`,

    exercise:
      "Create makeCounter() that returns a function storing its call count on itself as fn.count and incrementing it each call. Use a function declaration only.",

    notePrompt: "What does arguments hold that the declared parameters do not, and how is a var binding different from a property on the function object?",

    noteTerms: ["function object", "arguments", "array-like", "callability", "var binding", "object property"],

    exerciseTask: "Create makeCounter() returning a function that stores its call count on itself as fn.count and increments it each call.",

    exerciseConstraints: [

      "Use a function declaration only.",

      "The count lives on the function object, not in a closure variable.",

    ],

    exerciseDoneWhen: [

      "Calling the returned function increments fn.count each time.",

      "fn.count reads the current count from outside.",

    ],
    solutions: [
      {
        title: "Count stored on the function object",
        note: "The count is a normal property, so outside code can read and even overwrite it. That is what being an object means.",
        code: `function makeCounter() {
  function counter() {
    counter.count = counter.count + 1;
    return counter.count;
  }
  counter.count = 0;
  return counter;
}

var c = makeCounter();
console.log(c()); // -> 1
console.log(c()); // -> 2
console.log(c.count); // -> 2
c.count = 100;
console.log(c()); // -> 101`,
      },
      {
        title: "Read every argument with arguments",
        note: "arguments is array-like: it has length and indexes, but it is not an Array. Copy it with a loop when you need a true array.",
        code: `function sum() {
  var total = 0;
  for (var i = 0; i < arguments.length; i = i + 1) {
    total = total + arguments[i];
  }
  return total;
}

console.log(sum(1, 2, 3, 4)); // -> 10
console.log(sum()); // -> 0

var toArray = function () {
  var collectedArray = [];
  for (var i = 0; i < arguments.length; i = i + 1) {
    collectedArray[collectedArray.length] = arguments[i];
  }
  return collectedArray;
};
console.log(toArray("a", "b").length); // -> 2`,
      },
    ],
    checklist: [
      "Declare functions with the function keyword",
      "Use arguments instead of rest parameters",
      "Tell a var binding from a property on the function object",
      "Return explicitly; a bare return gives undefined",
      "Know that declarations hoist and expressions do not",
    ],
    realTalk:
      "Arrow functions (sugar this course shows only in translation) have no own this, no arguments, and cannot be used as constructors. A real function gets this from its call site, carries arguments, and can build objects with new, the pattern lesson 5 teaches. That is the difference the syntax was hiding.",
    quiz: [
      {
        q: "What does typeof function () {} return?",
        options: ["\"object\"", "\"function\"", "\"callable\"", "\"undefined\""],
        answer: 1,
        why: "typeof has a special case for callable objects and reports \"function\". It is the direct way to test callability without calling the value, a trait no property list names and Object.assign can never copy.",
        tests: "A function is a callable object",
      },
      {
        q: "What is available before a function expression is assigned?",
        options: ["The function body", "The whole expression", "Only the variable, as undefined", "A syntax error"],
        answer: 2,
        why: "The var binding hoists, but the assignment happens in place. Calling it early throws a TypeError.",
        tests: "Declarations hoist; expressions do not",
      },
      {
        q: "What is arguments?",
        options: ["A real Array", "An array-like object", "A string", "A copy of the parameters"],
        answer: 1,
        why: "It has length and numeric indexes but no array methods. Copy its indexes with a loop to convert it.",
        tests: "arguments is array-like, not an Array",
      },
      {
        q: "var plainObjectCopy = Object.assign({}, nextCount) copies enumerable own properties of a function. What is true of plainObjectCopy?",
        options: [
          "It is callable, all the data traveled",
          "It carries the properties but typeof says \"object\", callability stayed behind",
          "It is an array-like object with a length property",
          "The assignment throws, functions cannot be copied",
        ],
        answer: 1,
        why: "Object.assign copied nextCount's own enumerable properties, such as count, into the plain object. Non-enumerable built-in properties stayed behind, and callability is an internal engine trait rather than a property, so plainObjectCopy carries data but typeof says object and calling it would throw a TypeError.",
        tests: "Callability is not a property",
      },
      {
        q: "var alias = nextCount; (nextCount is a counter function). alias.count = 50; What is nextCount.count?",
        options: [
          "50, both names are one function object",
          "The old count, alias received a copy",
          "undefined, alias has its own count",
          "An error, functions cannot be aliased",
        ],
        answer: 0,
        why: "Functions are objects, so = copied the reference: alias and nextCount are two names for one function. Writing through either name changes the single shared object.",
        tests: "= copies the reference for objects and arrays",
      },
      {
        q: "function demoCounter() { var count = 1; demoCounter.count = demoCounter.count + 1; return count; } demoCounter.count = 10; What does console.log(demoCounter(), demoCounter.count) print?",
        options: ["1 11, the var is fresh each call and the property persists on demoCounter", "11 11, var count and demoCounter.count are one storage place", "1 10, the property is recreated inside each call", "undefined 11, a function cannot carry a count property"],
        answer: 0,
        why: "var count declares a binding in the call scope and starts at 1. demoCounter.count is a property on the function object: it was created by demoCounter.count = 10, survives the return, and the body increments it to 11.",
        tests: "Same spelling, two storage places: var count and demoCounter.count",
      },
    ],
  },
  {
    id: 4,
    title: "this, call, apply, bind",
    goal: "See that this is decided by the call site, then control it explicitly.",
    tier: 0,
    sugarReplaces: "arrow functions keeping the surrounding this",
    intro:
      "A real function does not own this, every call supplies it. The object before the dot, call, apply or bind: four ways to set it, each with a different way of passing the rest of the arguments. And when a nested call would lose the right this, an ordinary variable holds onto it. None of these are new syntax: call, apply and bind come with every function, found on one shared object rather than written onto each one.",
    sugarPreview: {
      text: "In everyday code an arrow callback inside a method keeps the method's this. setTimeout(callback, 0) only schedules that callback to run later; lesson 10 teaches the queue behind it. The lesson below takes apart how this is decided by the call site.",
      code: `const counterToIncrement = {
  countSoFar: 0,
  scheduleIncrement() {
    setTimeout(() => {
      this.countSoFar = this.countSoFar + 1;
      console.log(this.countSoFar); // -> 1, arrow kept the counter as this
    }, 0);
  },
};
counterToIncrement.scheduleIncrement();`,
    },
    concepts: [
      {
        heading: "this is decided by the call site",
        text: "A real function does not own its this. Every call carries a this with it: the object before the dot becomes this; calling the function on its own leaves this without a home (undefined in strict mode). greet below is a method in lesson 3's sense, a function stored as a property of speaker, so speaker.greet() supplies speaker. Same function, different call sites, different this.",
        purpose: "Watch one function answer with two different verdicts, depending on how it was called.",
        code: `function isThisSpeaker() {
  return this === speaker; // in strict mode a plain call makes this undefined
}

var speaker = { greet: isThisSpeaker };

console.log(speaker.greet()); // -> true, called through the object
console.log(isThisSpeaker());        // -> false, called on its own`,
      },
      {
        heading: "call sets this and lists arguments one by one",
        text: "call is not syntax, it is a property that comes to a function from the outside, and the reasoning chain is: a function is an object (lesson 3), so it can carry properties; the built-in ones, call, apply, bind, sit on one shared object that every function looks to, which is why greet.call works without anyone ever writing call onto greet. Its job: borrow the function for one invocation, the first argument becomes this, and the rest are passed on as normal comma-separated arguments.",
        purpose: "Watch greet run twice with two different this objects, arguments passed one by one.",
        code: `function greet(greeting) {
  return greeting + " " + this.name;
}

var alex = { name: "Alex" };
var kai = { name: "Kai" };

console.log(greet.call(alex, "Hello")); // -> Hello Alex
console.log(greet.call(kai, "Hey"));    // -> Hey Kai`,
      },
      {
        heading: "apply sets this and takes the arguments as an array",
        text: "apply is call with a different signature, a different shape and order of arguments it expects: this first, then an array-like of arguments. Same result, different packing, exactly what you need when the arguments are already collected in an array or in arguments itself.",
        purpose: "Watch the same call run through apply with its arguments packed in an array.",
        code: `function greet(greeting, punctuation) {
  return greeting + " " + this.name + punctuation;
}

var alex = { name: "Alex" };

console.log(greet.apply(alex, ["Hi", "!"])); // -> Hi Alex!
console.log(greet.call(alex, "Hi", "!"));    // -> Hi Alex!, same result, other packing`,
      },
      {
        heading: "bind returns a new function with this locked",
        text: "bind does not call anything. It returns a new function whose this is permanently the first argument; the call happens later, whenever, and however many times, the bound function is invoked.",
        purpose: "Watch the bound function stay reusable, same lock, many calls.",
        code: `function greet(greeting) {
  return greeting + " " + this.name;
}

var alex = { name: "Alex" };
var greetAlex = greet.bind(alex);

console.log(greetAlex("Hi"));    // -> Hi Alex
console.log(greetAlex("Hello")); // -> Hello Alex, the lock holds
console.log(typeof greetAlex);   // -> function, a new function, not a result`,
      },
      {
        heading: "Borrowing a method with call",
        text: "Recall lesson 3: a method is just a function stored as a property of an object. Borrowing one means a different object lends itself as this while that same function runs: call lets borrower run speaker's speak method without copying the code or the function onto borrower.",
        purpose: "Watch borrower borrow a speaker's method, no copying, just call.",
        code: `var speaker = {
  name: "Nova",
  speak: function (line) {
    return this.name + ": " + line;
  }
};

var borrower = { name: "Echo" };

console.log(speaker.speak.call(borrower, "hello")); // -> Echo: hello
console.log(speaker.speak("hi")); // -> Nova: hi, the original is untouched`,
      },
      {
        heading: "var self = this keeps the call site's this",
        text: "An inner function called on its own does not inherit the outer call's this, the call site decides, and a plain call supplies none. The fix is to capture this in an ordinary variable while it is still correct, and use that variable inside. In this example counter.count would also work, because the outer counter binding is reachable, but that hard-codes one object; self keeps whichever object this call supplied, so the same bump still works if another counter borrows it.",
        purpose: "Watch a detached inner call keep writing on the object thanks to self.",
        code: `var counter = {
  count: 0,
  bump: function () {
    var self = this;
    var incrementCount = function () {
      self.count = self.count + 1;
    };
    incrementCount(); // a plain inner call, this would be lost here, self keeps it
  },
};

counter.bump();
counter.bump();
console.log(counter.count); // -> 2, self carried this through the plain calls`,
        check: {
          q: "Why capture var self = this before the inner call?",
          options: ["An inner plain call would not inherit this from the method call","this is undefined inside every function body","self becomes a private property of the object","It copies the whole object for safety"],
          answer: 0,
          why: "this is decided per call. Inside the method it still points at the object, but the inner plain call would not, self freezes the value while it is correct.",
        },
      },
      {
        heading: "The sugar you'll meet: arrow keeps this",
        sugarMap: [
          { sugar: "const incrementCount = () => { this.count = this.count + 1; };", real: "var self = this; then a plain function reading self.count" },
        ],
        text: "An arrow function has no this of its own, so this inside it means the this of the code around it, the capture var self = this did by hand. That surrounding-code capture is called lexical this: lexical means taken from where the code is written, not from the call. When you meet () => { this.count = this.count + 1; } inside a method, read it as the self version below: the inner call cannot lose the object, because the arrow never asked the call site for a this.",
        purpose: "Watch the self capture do by hand what the arrow above does automatically.",
        codeSugar: `const counter = {
  count: 0,
  bump() {
    const incrementCount = () => { this.count = this.count + 1; };
    incrementCount();
  },
};
counter.bump();
counter.bump();
console.log(counter.count); // -> 2`,
        code: `var counter = {
  count: 0,
  bump: function () {
    var self = this;
    var incrementCount = function () { self.count = self.count + 1; };
    incrementCount();
  },
};
counter.bump();
counter.bump();
console.log(counter.count); // -> 2`,
        check: {
          q: "Inside a method you meet setTimeout(() => { this.done = true; }, 0). Whose done gets set?",
          options: ["The method's object's, the arrow borrows the surrounding this, like var self = this","The timer's, the call site decides, as with a plain function","Nobody, arrows cannot use this","A copy of the object"],
          answer: 0,
          why: "The arrow has no this of its own, so this is read from the enclosing method, the automatic version of capturing self before the inner call.",
        },
      },
    ],

    starter: `// Exercise: myBind(fn, ctx, ...presetArgs)
// Return a function that calls fn with ctx as this.
// Use apply and the arguments object, never call the built-in bind.

function myBind(fn, ctx) {
  // your code here
  return fn;
}

function greet(greeting, punct) {
  return greeting + " " + this.name + punct;
}

var helloKai = myBind(greet, { name: "Kai" }, "Hello");
console.log(helloKai("!"));
console.log(helloKai("?"));`,

    exercise:
      "Implement bind manually as myBind(fn, ctx, ...preset). Return a function that calls fn.apply(ctx, args). Then borrow a method from one object to another with call.",

    notePrompt: "What decides this at a call site, and how do call, apply and bind each change that decision?",

    noteTerms: ["call site", "call", "apply", "bind", "var self = this"],

    exerciseTask: "Implement myBind(fn, ctx, ...presetArgs), preset arguments passed one by one after ctx, returning a function that calls fn with ctx as this, then borrow a method from one object to another with call.",

    exerciseConstraints: [

      "Use fn.apply(ctx, args) inside the returned function.",

      "Preset arguments come before call-time arguments.",

    ],

    exerciseDoneWhen: [

      "The bound function runs with the locked this.",

      "The borrowed method reads the other object's properties.",

    ],
    solutions: [
      {
        title: "myBind with preset arguments",
        note: "arguments is array-like, so copy the values you need into real arrays with loops: preset values first, then call-time values.",
        code: `function myBind(fn, ctx) {
  var presetArgs = [];
  for (var i = 2; i < arguments.length; i = i + 1) {
    presetArgs[presetArgs.length] = arguments[i];
  }
  return function () {
    var argsToPass = [];
    for (var j = 0; j < presetArgs.length; j = j + 1) {
      argsToPass[argsToPass.length] = presetArgs[j];
    }
    for (var k = 0; k < arguments.length; k = k + 1) {
      argsToPass[argsToPass.length] = arguments[k];
    }
    return fn.apply(ctx, argsToPass);
  };
}

function greet(greeting, punct) {
  return greeting + " " + this.name + punct;
}

var helloKai = myBind(greet, { name: "Kai" }, "Hello");
console.log(helloKai("!")); // -> Hello Kai!
console.log(helloKai("?")); // -> Hello Kai?
console.log(typeof helloKai); // -> function`,
      },
      {
        title: "Borrowing a method with call",
        note: "speaker.speak is just a function. call lets a different object supply this without copying the method.",
        code: `var speaker = {
  name: "Nova",
  speak: function (line) {
    return this.name + ": " + line;
  }
};

var quiet = { name: "Echo" };
console.log(speaker.speak.call(quiet, "hello")); // -> Echo: hello
console.log(speaker.speak.apply(quiet, ["again"])); // -> Echo: again

var detached = speaker.speak;
console.log(typeof detached); // -> function
console.log(detached.call({ name: "Borrowed" }, "works")); // -> Borrowed: works`,
      },
    ],
    checklist: [
      "this is set by how the function is called",
      "call passes arguments one by one",
      "apply passes an array-like second argument",
      "bind returns a new function and does not call it",
      "Store var self = this before a callback",
    ],
    realTalk:
      "If a function is extracted from an object and called on its own, this is not the object. That is not a bug; it is the call site doing exactly what it was told.",
    quiz: [
      {
        q: "What decides this inside a normal function?",
        options: ["Where the function was written", "How the function is called", "The function name", "The return value"],
        answer: 1,
        why: "A real function receives this from its call site. Only arrow functions capture this lexically.",
        tests: "this is decided by the call site",
      },
      {
        q: "What is the second argument of apply?",
        options: ["A single value", "An array-like of arguments", "The this object", "A callback"],
        answer: 1,
        why: "apply(thisArg, argsArray) spreads the array-like into the parameter list.",
        tests: "apply sets this and takes the arguments as an array",
      },
      {
        q: "What does bind return?",
        options: ["The result of calling the function", "A new function with this fixed", "The this object", "undefined"],
        answer: 1,
        why: "bind returns a new function. The call happens later, when you invoke that new function.",
        tests: "bind returns a new function with this locked",
      },
      {
        q: "var detached = speaker.speak; What does detached hold?",
        options: [
          "A reference to the same function, not a copy",
          "A copy of the function",
          "The result of calling speak",
          "Only the function's name",
        ],
        answer: 0,
        why: "Methods are function objects, so = copied the reference. detached.call(anyObject, line) runs the same code with a different this, lesson 1's reference rule, applied to functions.",
        tests: "= copies the reference for objects and arrays",
      },
      {
        q: "function forward() { return greet.apply(this, arguments); }, why can arguments be passed to apply as-is?",
        options: [
          "arguments is array-like, exactly the shape apply's second argument expects",
          "arguments is a real Array",
          "apply converts strings automatically",
          "It cannot, converting arguments to a true array is required first",
        ],
        answer: 0,
        why: "apply's second parameter only needs length and indexes, and arguments has both. Forwarding needs no conversion; conversion is needed only when a true array is required.",
        tests: "arguments is array-like, not an Array",
      },
    ],
  },
  {
    id: 5,
    title: "Objects & Prototype: The Real Class",
    goal: "Replace the class keyword with a constructor function, prototype methods and prototype-chain walking.",
    tier: 0,
    sugarReplaces: "class, extends, constructor, super",
    intro:
      "A class is syntax sugar for two plain moves: a constructor function that fills this, and methods assigned to its prototype so every instance shares one copy. new runs those moves; the prototype chain lets one constructor reuse another's. None of it is hidden, all of it can be written by hand.",
    sugarPreview: {
      text: "In everyday code class, extends and super spell constructors and inheritance, and the lesson below takes apart the prototype links they build.",
      code: `class Person {
  constructor(personName) { this.name = personName; }
  greet() { return "hi " + this.name; }
}
class Student extends Person {
  constructor(personName, gradeReceived) { super(personName); this.grade = gradeReceived; }
}
const studentToGreet = new Student("Ada", "A");
console.log(studentToGreet.greet()); // -> hi Ada
console.log(studentToGreet instanceof Person); // -> true`,
    },
    concepts: [
      {
        heading: "new builds the object in four steps",
        text: "First, Dog.prototype: when the engine creates Dog, it automatically gives Dog its own prototype property whose value is an object. That object is not an instance and is not copied into one. new Dog(\"Rex\") then creates a fresh object, links it to Dog.prototype (its internal prototype link points at that object), calls Dog with this set to the fresh object, and hands the fresh object back, unless the constructor returns an object of its own. The link is not a property named prototype on rex, so rex.prototype reads as undefined. The next concept puts shared methods on Dog.prototype.",
        purpose: "Watch Dog.prototype exist as the constructor's own object property, distinct from rex and from any rex.prototype property.",
        code: `function Dog(name) {
  // new made the object and set this to it:
  this.name = name;
  this.tricks = [];
}

console.log(typeof Dog.prototype); // -> object, created with Dog
var rex = new Dog("Rex");
console.log(rex.name);   // -> Rex
console.log(rex.tricks); // -> [], the constructor built this one
console.log(typeof rex); // -> object
console.log(rex.prototype); // -> undefined, link is not a property`,
        check: {
          q: "What does new Dog(\"Rex\") do before running the constructor body?",
          options: ["Creates an empty object linked to Dog.prototype and sets this to it","Copies Dog.prototype onto the new object","Calls Dog once to warm it up","Creates a string with the name"],
          answer: 0,
          why: "Four steps: fresh object, prototype link, constructor call with this bound, and the object returned. The body's writes on this land on that fresh object.",
        },
      },
      {
        heading: "Prototype methods are shared, not copied",
        text: "This sharing should already feel familiar: lesson 4 found call, apply and bind worked without anyone writing them onto each function, they were found on a shared object every function looks to. That shared object has a name, the prototype, and from this lesson on the mechanism is yours to use: a method assigned to Dog.prototype exists once. Instances do not own it, reaching rex.bark walks the prototype link and finds it on the prototype. hasOwnProperty asks whether a property is the object's own: name is on rex itself, bark is not, it is inherited through the link. That makes the split visible.",
        purpose: "Watch the instance own its data but borrow its method.",
        code: `function Dog(name) {
  this.name = name;
}

Dog.prototype.bark = function () {
  return "Woof " + this.name;
};

var rex = new Dog("Rex");
console.log(rex.bark()); // -> Woof Rex, found through the prototype link
console.log(rex.hasOwnProperty("name")); // -> true, own property
console.log(rex.hasOwnProperty("bark")); // -> false, lives on the prototype`,
        diagram: "proto-chain",
        diagramTitle: "Prototype chain: rex finds bark above itself",
        diagramCaption: "rex owns name, not bark. Lookup misses on rex, follows the prototype link to Dog.prototype, and finds the one shared bark function.",
        diagramLabels: ["rex: own name Rex", "Dog.prototype: bark", "Object.prototype", "null"],
      },
      {
        heading: "Inheritance: link prototypes, then repair the constructor",
        text: "Student inherits by calling the parent constructor for its own state (Person.call(this, name)) and replacing its prototype with an object linked to the parent's (Object.create(parent) builds an empty object that looks to parent, the same prototype link, used by hand). The constructor property is then repaired, each prototype keeps a back-pointer to the function that built it, because replacing the prototype destroyed it. Every line here has a sugar name: Person.call(this, name) is what super(name) runs, Object.create(Person.prototype) is what extends builds, and the constructor repair is what class does silently.",
        purpose: "Watch a Student answer both a Person call and its own, through one chain.",
        code: `function Person(name) {
  this.name = name;
}
Person.prototype.sayHi = function () {
  return "Hi, " + this.name;
};

function Student(name, subject) {
  Person.call(this, name); // parent state, with this = the new student
  this.subject = subject;
}
Student.prototype = Object.create(Person.prototype); // link the chain
Student.prototype.constructor = Student; // repair the broken pointer
Student.prototype.study = function () {
  return this.name + " studies " + this.subject;
};

var student = new Student("Mira", "math");
console.log(student.sayHi()); // -> Hi, Mira, found up the chain
console.log(student.study()); // -> Mira studies math`,
        check: {
          q: "Why repair Student.prototype.constructor after Object.create?",
          options: ["Replacing the prototype removed the constructor property, so it points at Person","Object.create requires a constructor to work","The repair gives Student new methods","Without it, new Student returns a Person"],
          answer: 0,
          why: "Student.prototype = Object.create(...) wiped the old prototype, including its constructor pointer. Setting it back keeps Student.prototype.constructor answering Student.",
        },
      },
      {
        heading: "instanceof walks the same chain",
        text: "instanceof does not compare constructors, it checks whether the constructor's prototype appears somewhere in the object's prototype chain. A Student is an instance of both Student and Person because both prototypes sit on one chain.",
        purpose: "Watch one object satisfy three instanceof checks through a single chain.",
        code: `function Person(name) {
  this.name = name;
}
function Student(name, subject) {
  Person.call(this, name);
  this.subject = subject;
}
Student.prototype = Object.create(Person.prototype);

var student = new Student("Mira", "math");
console.log(student instanceof Student); // -> true, direct link
console.log(student instanceof Person); // -> true, Person.prototype is up the chain
console.log(student instanceof Object); // -> true, the chain ends there`,
        check: {
          q: "Why is student instanceof Person true even though Student built student?",
          options: ["Student.prototype links to Person.prototype, so the chain passes through it","Person.call copied Person's methods onto student","instanceof compares constructor names","Student extends Person internally"],
          answer: 0,
          why: "instanceof walks student's prototype chain looking for Person.prototype. Object.create(Person.prototype) placed exactly that object one step up the chain.",
        },
      },
      {
        heading: "Methods that return this enable chaining",
        text: "A prototype method that returns this hands the same instance back to the next call, so calls chain on one line. this is the instance, returning it is returning the object the method just worked on.",
        purpose: "Watch two chained calls operate on the same dog.",
        code: `function Dog(name) {
  this.name = name;
  this.tricks = [];
}

Dog.prototype.learn = function (trick) {
  this.tricks[this.tricks.length] = trick;
  return this; // hand the same instance back
};

var rex = new Dog("Rex");
console.log(rex.learn("sit").learn("roll").tricks.length); // -> 2`,
      },
      {
        heading: "The sugar you'll meet: class, extends, super",
        sugarMap: [
          { sugar: "class Person { greet() { ... } }", real: "function Person(...) plus Person.prototype.greet = function () { ... }" },
          { sugar: "class Student extends Person", real: "Student.prototype linked to Person.prototype with Object.create" },
          { sugar: "super(name)", real: "Person.call(this, name) inside the Student constructor" },
        ],
        text: "The class spelling maps onto this lesson's machine: constructor is the constructor function, methods written inside the class body land on the prototype, extends links the child's prototype to the parent's, and super(name) runs the parent constructor on the new instance, Person.call(this, name) by hand. When you meet class Student extends Person, read it as the prototype wiring below.",
        purpose: "Watch the prototype wiring do the same jobs the class above spells shorter.",
        codeSugar: `class Person {
  constructor(name) { this.name = name; }
  greet() { return "hi " + this.name; }
}
class Student extends Person {
  constructor(name, grade) {
    super(name);
    this.grade = grade;
  }
}
const student = new Student("Ada", "A");
console.log(student.greet()); // -> hi Ada
console.log(student instanceof Person); // -> true`,
        code: `function Person(name) { this.name = name; }
Person.prototype.greet = function () { return "hi " + this.name; };
function Student(name, grade) {
  Person.call(this, name);
  this.grade = grade;
}
Student.prototype = Object.create(Person.prototype);
Student.prototype.constructor = Student;
var student = new Student("Ada", "A");
console.log(student.greet()); // -> hi Ada
console.log(student instanceof Person); // -> true`,
        check: {
          q: "You meet class Dog extends Animal { speak() { return \"woof\"; } }. Where does speak live?",
          options: ["On Dog.prototype, shared by all dogs, class methods are prototype methods","Copied onto every dog instance","On Animal.prototype","Inside the constructor"],
          answer: 0,
          why: "Class body methods are prototype methods. extends only links Dog.prototype up to Animal.prototype; speak itself sits on Dog.prototype.",
        },
      },
    ],

    starter: `// Exercise: build Cat with a meow method on the prototype.
// new Cat("Tom").meow() should return "Tom says meow".

function Cat(name) {
  // store the name
}

Cat.prototype.meow = function () {
  // return the sentence
};

var tom = new Cat("Tom");
console.log(tom.meow());`,

    exercise:
      "Build Cat(name) with meow() on the prototype. Then build Student(name, subject) that inherits from Person via Object.create and fixes its constructor.",

    notePrompt: "Walk through what new does in four steps, and why methods belong on the prototype instead of in the constructor.",

    noteTerms: ["new", "prototype", "shared method", "instanceof", "constructor repair"],

    exerciseTask: "Build Cat(name) with meow() on the prototype, then Student(name, subject) inheriting from Person via Object.create with its constructor fixed.",

    exerciseConstraints: [

      "Methods go on prototypes, not inside constructors.",

      "Repair Student.prototype.constructor after linking.",

    ],

    exerciseDoneWhen: [

      "A Cat instance meows with its own name.",

      "A Student instance is instanceof both Student and Person.",

    ],
    solutions: [
      {
        title: "Cat with a shared method",
        note: "hasOwnProperty is the proof: name lives on the instance, meow lives on the prototype.",
        code: `function Cat(name) {
  this.name = name;
  this.lives = 9;
}

Cat.prototype.meow = function () {
  return this.name + " says meow";
};

Cat.prototype.loseLife = function () {
  this.lives = this.lives - 1;
  return this.lives;
};

var tom = new Cat("Tom");
console.log(tom.meow()); // -> Tom says meow
console.log(tom.lives); // -> 9
console.log(tom.loseLife()); // -> 8
console.log(tom.hasOwnProperty("meow")); // -> false
console.log(Cat.prototype.hasOwnProperty("meow")); // -> true`,
      },
      {
        title: "Manual inheritance",
        note: "Object.create(Person.prototype) makes the chain without running Person. The constructor repair keeps Student.prototype.constructor pointing at Student.",
        code: `function Person(name) { this.name = name; }
Person.prototype.sayHi = function () {
  return "Hi, " + this.name;
};

function Student(name, subject) {
  Person.call(this, name);
  this.subject = subject;
}

Student.prototype = Object.create(Person.prototype);
Student.prototype.constructor = Student;
Student.prototype.study = function () {
  return this.name + " studies " + this.subject;
};

var s = new Student("Mira", "math");
console.log(s.sayHi()); // -> Hi, Mira
console.log(s.study()); // -> Mira studies math
console.log(s.constructor === Student); // -> true
console.log(s instanceof Person); // -> true`,
      },
    ],
    checklist: [
      "Put methods on the prototype, not in the constructor",
      "Use new to create an instance",
      "Call the parent constructor with Parent.call(this, ...)",
      "Link prototypes with Object.create(Parent.prototype)",
      "Restore constructor after replacing the prototype",
    ],
    realTalk:
      "Log any class instance and open its [[Prototype]], the console label for its internal prototype link, not a property named prototype. A class builds a constructor function and prototype wiring like this lesson, with extra rules around calling without new, enumerable flags, constructor-side methods and super. The manual version shows the main wiring, not every class behaviour.",
    quiz: [
      {
        q: "What does new Dog(\"Rex\") create first?",
        options: ["A copy of Dog.prototype", "An empty object linked to Dog.prototype", "A global object", "A string"],
        answer: 1,
        why: "new creates a fresh object, links its prototype to Dog.prototype, then runs Dog with this bound to it.",
        tests: "new builds the object in four steps",
      },
      {
        q: "Where does rex.bark live?",
        options: ["On rex", "On Dog.prototype", "On Object.prototype", "In a closure"],
        answer: 1,
        why: "The method is assigned once to Dog.prototype and found through the prototype chain.",
        tests: "Prototype methods are shared, not copied",
      },
      {
        q: "Why put methods on the prototype?",
        options: ["They run faster", "One shared copy instead of one per instance", "They become private", "They can use new"],
        answer: 1,
        why: "Prototype methods are allocated once. Methods inside the constructor create a new function for every instance.",
        tests: "Prototype methods are shared, not copied",
      },
      {
        q: "var alias = rex; alias.name = \"Ace\"; What is rex.name?",
        options: [
          "Ace, = copied the reference, so rex and alias are two variable names for one object",
          "Rex, alias received a copy",
          "undefined, the rename broke rex",
          "Ace, but only until rex.bark() runs",
        ],
        answer: 0,
        why: "rex is an object, so = copied its reference into alias. Renaming through alias renamed the instance itself, the prototype plays no role in that.",
        tests: "= copies the reference for objects and arrays",
      },
      {
        q: "Dog.prototype.bark = function () { ... };, what kind of value is stored on the prototype?",
        options: [
          "A function, prototypes store callable properties like any object",
          "A class definition",
          "A copy of the method per future instance",
          "A special method type the engine treats differently",
        ],
        answer: 0,
        why: "Prototype methods are function values stored under keys, exactly like add.description stored a string. The prototype is just an object carrying callable properties.",
        tests: "A function is a callable object",
      },
    ],
  },
  {
    id: 6,
    title: "Property Descriptors: defineProperty",
    goal: "Control data-property flags and build get/set accessors with descriptors.",
    tier: 1,
    sugarReplaces: "plain assignment and get/set syntax",
    intro:
      "When obj.age = 21 creates a new own data property, it defines that property with three flags silently set to true. Assignment to an existing property, or through an inherited setter, follows a different path, named at the end of the lesson. Object.defineProperty is the long form that makes those flags explicit, and every flag you leave out defaults to false. The flags decide who can write, list, or delete the property; accessors swap value for a get/set pair.",
    sugarPreview: {
      text: "In everyday code plain assignment creating a new own data property stores it with every flag true, while get and set syntax runs code on read and write, and the lesson below takes apart the descriptors behind both.",
      code: `const accountToUpdate = {
  balanceInDollars: 100,
  get balanceInCents() { return this.balanceInDollars * 100; },
  set balanceInCents(centsToSet) { this.balanceInDollars = centsToSet / 100; },
};
accountToUpdate.balanceInCents = 250;
console.log(accountToUpdate.balanceInDollars); // -> 2.5, set ran
console.log(accountToUpdate.balanceInCents); // -> 250, get ran`,
    },
    concepts: [
      {
        heading: "A newly assigned property gets every flag true",
        text: "When obj.age = 21 creates a new own data property, it does more than store a value: it defines the property with writable (can be assigned), enumerable (listed or copied) and configurable (can be deleted or redefined) all true. A descriptor is the object describing those choices; Object.getOwnPropertyDescriptor returns that descriptor for a named own property, showing what assignment silently picked. The long form makes those choices explicit.",
        purpose: "Watch the descriptor that the short assignment form created.",
        code: `var person = { name: "Lydia" };
person.age = 21;

var descriptor = Object.getOwnPropertyDescriptor(person, "age");
console.log(descriptor.writable); // -> true
console.log(descriptor.enumerable); // -> true
console.log(descriptor.configurable); // -> true`,
      },
      {
        heading: "Missing flags default to false on a new property",
        text: "defineProperty with only a value leaves every flag false. The property exists and reads fine, but it cannot be written, it hides from Object.keys and for-in, a loop over keys, and it cannot be deleted or redefined. Object.keys(person) returns an array of the enumerable own property names; Concept 4 gives that rule in full.",
        purpose: "Watch a defined property exist, read, and stay invisible to Object.keys, the list of enumerable own names.",
        code: `var person = { name: "Lydia" };
Object.defineProperty(person, "age", { value: 21 });

console.log(person.age); // -> 21, the property exists
console.log(person.hasOwnProperty("age")); // -> true, it is own
console.log(Object.keys(person)); // -> ["name"], age is not enumerable`,
        check: {
          q: "defineProperty(obj, \"bar\", { value: 2 }), what did bar NOT get?",
          options: ["A value, that was provided","writable, enumerable and configurable, all default to false","Its spot in memory","A prototype link"],
          answer: 1,
          why: "Every missing descriptor flag defaults to false: not writable, not enumerable, not configurable. The classic trap is expecting assignment-like behavior from the long form.",
        },
      },
      {
        heading: "writable: false makes assignment silently fail",
        text: "A non-writable property keeps its value: assigning to it does nothing in sloppy mode, no error, no change. Reading it back proves the write was refused, not lost.",
        purpose: "Watch a write land nowhere at all.",
        code: `var config = { version: 1 };
Object.defineProperty(config, "version", {
  value: 2,
  writable: false,
  enumerable: true,
  configurable: true,
});

config.version = 3;
console.log(config.version); // -> 2, the write was ignored
console.log(Object.keys(config)); // -> ["version"], enumerable this time`,
      },
      {
        heading: "Object.keys lists enumerable own properties only",
        text: "Object.keys walks the object's own properties and keeps exactly the enumerable ones. Enumerable is a property flag, not a judgment: defineProperty controls it, and inherited properties never leak in, only own properties qualify.",
        purpose: "Watch one flag decide whether a property appears.",
        code: `var mixedVisibilityObject = { a: 1 };
Object.defineProperty(mixedVisibilityObject, "b", { value: 2, enumerable: true });
Object.defineProperty(mixedVisibilityObject, "c", { value: 3, enumerable: false });

console.log(Object.keys(mixedVisibilityObject)); // -> ["a","b"], c exists but hides
console.log(mixedVisibilityObject.c); // -> 3, still there when read directly`,
      },
      {
        heading: "configurable: false prevents deletion and redefinition",
        text: "Configurable controls whether a property can be deleted or its descriptor changed. With configurable: false, delete leaves it in place and defineProperty cannot redefine it. Showing that refusal needs one seeded tool, taught in full in lesson 11: in try { risky lines } catch (error) { recovery lines }, if a try line throws, the rest of the try block is skipped and catch runs with the thrown error bound to error; if nothing throws, catch is skipped. error.name is a string naming the error type, here \"TypeError\". Here try/catch only lets the refusal print instead of stopping the snippet.",
        purpose: "Watch delete fail, then try/catch catch the redefinition error and print its error.name.",
        code: `var config = {};
Object.defineProperty(config, "version", {
  value: 2,
  writable: true,
  enumerable: true,
  configurable: false,
});
delete config.version;
console.log(config.version); // -> 2, delete could not remove it
try {
  Object.defineProperty(config, "version", { enumerable: false });
} catch (error) {
  console.log(error.name); // -> TypeError, cannot redefine it
}`,
      },
      {
        heading: "Accessors are get and set instead of value and writable",
        text: "A descriptor describes either a data property (value, writable) or an accessor property (get, set). An accessor has no stored value of its own: reading runs get, writing runs set, the machinery behind getter and setter syntax.",
        purpose: "Watch cents convert through get and set with nothing stored in between.",
        code: `var account = { balance: 100 };
Object.defineProperty(account, "cents", {
  get: function () {
    return this.balance * 100;
  },
  set: function (centsToSet) {
    this.balance = centsToSet / 100;
  },
  enumerable: true,
  configurable: true,
});

account.cents = 250;
console.log(account.balance); // -> 2.5, set ran
console.log(account.cents); // -> 250, get ran`,
      },
      {
        heading: "The sugar you'll meet: get and set syntax",
        sugarMap: [
          { sugar: "get cents() { ... }", real: "Object.defineProperty(account, \"cents\", { get: function () { ... } })" },
          { sugar: "set cents(centsToSet) { ... }", real: "Object.defineProperty(account, \"cents\", { set: function (centsToSet) { ... } })" },
        ],
        text: "Writing get cents() {} and set cents(centsToSet) {} inside an object literal defines an enumerable, configurable accessor descriptor. The manual version below sets those flags explicitly so it matches. Plain assignment account.age = 21 is the other spelling to recognize only when it creates a new own data property: then value, writable, enumerable and configurable are all true. Assignment can also invoke an inherited setter instead of creating a property.",
        purpose: "Watch defineProperty build the same enumerable, configurable accessor the syntax above spells shorter.",
        codeSugar: `const account = {
  balance: 100,
  get cents() { return this.balance * 100; },
  set cents(centsToSet) { this.balance = centsToSet / 100; },
};
account.cents = 250;
console.log(account.balance); // -> 2.5, set ran
console.log(account.cents); // -> 250, get ran`,
        code: `var account = { balance: 100 };
Object.defineProperty(account, "cents", {
  get: function () { return this.balance * 100; },
  set: function (centsToSet) { this.balance = centsToSet / 100; },
  enumerable: true,
  configurable: true,
});
account.cents = 250;
console.log(account.balance); // -> 2.5, set ran
console.log(account.cents); // -> 250, get ran`,
        check: {
          q: "You meet get fullName() { return this.first + \" \" + this.last; } in an object. What is stored under fullName?",
          options: ["Nothing, reading fullName runs the getter each time","The joined string, updated on every write","A descriptor with writable true","A copy of first"],
          answer: 0,
          why: "An accessor property stores get and set functions, not a value. Every read runs the getter, exactly like the defineProperty version.",
        },
      },
    ],

    starter: `// Exercise: Make Object.keys return both properties.
// Define age with enumerable: true so Object.keys sees it.

var person = new Object();
person.name = "Lydia";

// your defineProperty call here

console.log(Object.keys(person).length); // should be 2`,

    exercise:
      "Use Object.defineProperty to add an age property to person with enumerable: true so Object.keys(person) returns [\"name\", \"age\"]. Without enumerable: true it defaults to false and disappears from Object.keys.",

    notePrompt: "Which flags does a newly assigned property get, which does defineProperty default to, and what does each flag control?",

    noteTerms: ["writable", "enumerable", "configurable", "defineProperty", "accessor"],

    exerciseTask: "Use Object.defineProperty to add an age property to person so Object.keys(person) returns [\"name\", \"age\"].",

    exerciseConstraints: [

      "Set enumerable: true explicitly.",

      "Without it the flag defaults to false and age disappears from Object.keys.",

    ],

    exerciseDoneWhen: [

      "Object.keys(person) returns [\"name\", \"age\"].",

      "person.age reads the value you set.",

    ],
    solutions: [
      {
        title: "Both properties visible",
        note: "With enumerable: true, Object.keys lists the defineProperty-created property alongside the normally assigned one.",
        code: `var person = new Object();
person.name = "Lydia";

Object.defineProperty(person, "age", {
  value: 21,
  writable: true,
  enumerable: true,
  configurable: true
});

console.log(Object.keys(person).length); // 2
console.log(Object.keys(person)); // ["name", "age"]`,

      },
      {
        title: "Read-only property",
        note: "With writable: false, assignment in sloppy mode does nothing and the value stays put.",
        code: `var config = new Object();
config.version = 1;

Object.defineProperty(config, "version", {
  value: 2,
  writable: false,
  enumerable: true,
  configurable: false
});

config.version = 3;
console.log(config.version); // -> 2
console.log(Object.keys(config)); // -> ["version"]

delete config.version;
console.log(config.version); // -> 2`,
      },
    ],
    checklist: [
      "Use Object.defineProperty to set flags explicitly",
      "Remember missing flags default to false",
      "Use Object.getOwnPropertyDescriptor to inspect",
      "Object.keys only lists enumerable own properties",
      "Assignment creating a new own data property is sugar for all three flags true",
      "Accessors use get and set instead of value and writable",
    ],
    realTalk:
      "When obj.age = 21 creates a new own data property, it is not magic: it matches Object.defineProperty(obj, \"age\", { value: 21, writable: true, enumerable: true, configurable: true }) written in short form. Assignment to an existing property, or through an inherited setter, can differ. The long form is what gives you control, and the default for every missing flag is false.",
    quiz: [
      {
        q: "What does Object.keys return for a property defined with enumerable: false?",
        options: ["The property name", "Nothing for that property", "A syntax error", "undefined"],
        answer: 1,
        why: "Object.keys only returns enumerable own properties. A non-enumerable property is invisible to it.",
        tests: "Object.keys lists enumerable own properties only",
      },
      {
        q: "What happens when you omit writable in defineProperty?",
        options: ["It defaults to true", "It defaults to false", "It throws an error", "It copies from the prototype"],
        answer: 1,
        why: "Every missing descriptor flag defaults to false, including writable.",
        tests: "Missing flags default to false on a new property",
      },
      {
        q: "What does an accessor descriptor carry instead of value and writable?",
        options: ["get and set", "read and write", "open and closed", "has and gives"],
        answer: 0,
        why: "Accessor properties are defined with get and set functions; a single descriptor cannot mix them with value and writable.",
        tests: "Accessors are get and set instead of value and writable",
      },
      {
        q: "var alias = person; alias.age = 30; What is person.age when age was created by normal assignment?",
        options: [
          "30, assignment changed the one shared object",
          "21, alias received a copy",
          "undefined",
          "An error, age is not writable",
        ],
        answer: 0,
        why: "Normal assignment makes age writable, and = copied the reference: person and alias are two names for one object. The flag story and the reference story stack.",
        tests: "= copies the reference for objects and arrays",
      },
      {
        q: "Reading account.cents runs the getter. What is this inside it?",
        options: [
          "account, the accessor is invoked through the object",
          "The cents property itself",
          "undefined, always",
          "The descriptor object",
        ],
        answer: 0,
        why: "Accessors are functions, so the call-site rule applies: reading account.cents calls get with this = account. That is why this.balance reaches the real property.",
        tests: "this is decided by the call site",
      },
    ],
  },
  {
    id: 7,
    title: "Coercion & Equality",
    goal: "Understand +, == vs ===, and how property keys become strings or Symbols.",
    tier: 0,
    sugarReplaces: "== vs ===, implicit coercion, template coercion",
    intro:
      "JavaScript converts types in more places than you notice. + flips between adding and joining, == converts before comparing while === refuses to, and property keys become strings or Symbols, so the object you used as a key became \"[object Object]\". The mechanism has a name, ToPrimitive, and objects can control it.",
    sugarPreview: {
      text: "In everyday code template literals build strings with embedded values and === compares without converting types. Number(text) explicitly converts text to a number; the lesson below takes apart the coercion rules behind both.",
      code: `const enteredCodeAsText = "42";
console.log(\`entered code: \${enteredCodeAsText}\`); // -> entered code: 42
console.log(enteredCodeAsText === 42); // -> false, string is not number
console.log(Number(enteredCodeAsText) === 42); // -> true, converted first`,
    },
    concepts: [
      {
        heading: "== coerces, === does not",
        text: "== converts the operands to a common type before comparing; ===, strict equality, compares type and value with no conversion. Same pair of values, opposite answers, which is why this course writes === everywhere and reaches for == only deliberately.",
        purpose: "Watch one pair split into two answers by the operator alone.",
        code: `var numberFive = 5;
var stringFive = "5";

console.log(numberFive == stringFive); // -> true, == coerced "5" to 5
console.log(numberFive === stringFive); // -> false, === compared type first

console.log(null == undefined); // -> true, the one special pair
console.log(null === undefined); // -> false`,
      },
      {
        heading: "ToPrimitive: the hint chooses valueOf or toString first",
        text: "When an object meets + or a string context, the engine converts it to a primitive first: ToPrimitive. valueOf returns a primitive value for the object, toString returns its string form, and String(value) converts a value to a string. The hint says which kind of primitive it would prefer. A number hint, from wallet - 0, tries valueOf first. A string hint, from String(wallet), tries toString first. A default hint is what + gives, and for an ordinary object like wallet it tries valueOf first, the same order as number, so wallet + \"\" gives \"2\", not \"2 dollars\". Defining both methods controls the conversion; arrays join, so [1, 2] becomes \"1,2\".",
        purpose: "Watch one wallet answer by hint: number and default try valueOf first, string tries toString first.",
        code: `var wallet = {
  dollars: 2,
  valueOf: function () {
    return this.dollars;
  },
  toString: function () {
    return this.dollars + " dollars";
  }
};

console.log(wallet - 0); // -> 2, number hint: valueOf ran first
console.log(wallet + 1); // -> 3, default hint from +: valueOf ran first
console.log(wallet + ""); // -> 2, default hint: valueOf first
console.log(String(wallet)); // -> 2 dollars, string hint: toString ran first`,
      },
      {
        heading: "Deriving [] == ![] one conversion at a time",
        text: "Boolean(value) asks whether a value is truthy, so Boolean([]) is true, an array is an object, and ![] is false. Number and String make the conversions explicit: false becomes 0, [] becomes the empty string through ToPrimitive, and that becomes 0, so [] == ![] is true. That test drives ||, logical OR, needed from lesson 15: left || right returns left when left is truthy, otherwise right, and short-circuits, so the right side is not evaluated when the left is truthy. storedList || [] is the fallback idiom, but 0 and \"\" fall back too. Its partner &&, logical AND, needed in lesson 14: left && right returns left when left is falsy, otherwise right, and short-circuits when the left is falsy.",
        purpose: "Watch each side of [] == ![] become 0, then || return a fallback only for a falsy left side.",
        code: `console.log(Boolean([])); // -> true, an object is truthy
console.log(![]); // -> false
console.log(Number(false)); // -> 0
console.log(String([])); // -> "", array toString joins zero elements
console.log(Number("")); // -> 0
console.log([] == ![]); // -> true, both sides converted to 0
var storedList; // undefined: no list stored yet
console.log(storedList || []); // -> [], fallback array
console.log(0 || "fallback"); // -> fallback, 0 is falsy, so it falls back too
function fallbackValue() { console.log("fallback ran"); return "fallback"; }
console.log("kept" || fallbackValue()); // -> kept, never ran
console.log("" || fallbackValue()); // -> fallback ran, then fallback`,
        check: {
          q: "In [] == ![], what number do both sides become?",
          options: ["0", "1", "NaN", "They stay an array and a boolean"],
          answer: 0,
          why: "![] is false and false converts to 0. [] converts to the empty string, which converts to 0. Loose equality compares 0 with 0.",
        },
      },
      {
        heading: "+ adds numbers, concatenates strings",
        text: "The + operator looks at its operands: if either side is a string, + concatenates; with two numbers it adds. Other operators coerce differently, subtraction always goes numeric. That asymmetry is why \"10\" - 5 is 5 while \"10\" + 5 is \"105\".",
        purpose: "Watch + flip between adding and joining based on one operand.",
        code: `console.log(5 + 5); // -> 10, two numbers, added
console.log("5" + 5); // -> 55, one string, concatenated
console.log("10" + 5); // -> 105
console.log("10" - 5); // -> 5, subtraction forces numeric`,
      },
      {
        heading: "== unwraps wrapper objects against primitives",
        text: "new String(\"\") creates a wrapper object. Against a primitive, == unwraps it and compares the inside, that is why \"\" == new String(\"\") is true. Two wrappers compared to each other are two objects: references compared, no unwrapping, false.",
        purpose: "Watch == unwrap one wrapper but refuse to unwrap two.",
        code: `var emptyStringWrapper = new String("");

console.log("" == emptyStringWrapper); // -> true, == unwrapped it to ""
console.log("" === emptyStringWrapper); // -> false, === never converts
console.log(emptyStringWrapper == new String("")); // -> false, two objects, references compared`,
      },
      {
        heading: "Property keys become strings or Symbols",
        text: "Whatever you place inside obj[...] becomes a property key, and keys are strings: a number key 42 is stored as \"42\", and an object as a key is converted to its string form first, so every plain object lands on the same key: \"[object Object]\". One second key kind, Symbol, exists, lesson 14 uses one, Symbol.iterator, as a key. The rule to keep: every key you write becomes a string; a Symbol is the one kind you cannot reach by accident.",
        purpose: "Watch two different object keys collapse into one string key.",
        code: `var box = {};
var firstKeyObject = { id: 1 };
var secondKeyObject = { id: 2 };

box[firstKeyObject] = "first value";
box[secondKeyObject] = "second value"; // overwrote the same key!

console.log(box["[object Object]"]); // -> second value, both collided
console.log(Object.keys(box)); // -> ["[object Object]"], one key total

box[42] = "answer";
console.log(box["42"]); // -> answer, number keys become strings too`,
        check: {
          q: "obj[{ id: 1 }] = 1; obj[{ id: 2 }] = 2; What does Object.keys(obj) return?",
          options: ["Both object keys, converted","[\"[object Object]\"], both objects became the same string key","An error, objects cannot be keys","[], objects are not enumerable"],
          answer: 1,
          why: "Keys are strings: each object converts to \"[object Object]\", so the second write overwrites the first. One key, one value.",
        },
      },
      {
        heading: "The sugar you'll meet: template literals",
        sugarMap: [
          { sugar: "a backtick string with an embedded value", real: "string concatenation: convert the value to a string, then glue the pieces" },
        ],
        text: "A template literal with an embedded value converts that value to a string, the string hint from this lesson, so an object's toString runs, exactly like String(wallet) or wallet + \"\" after valueOf. When you meet the backtick spelling in real code, read each embedded slot as: convert this to string, then glue the pieces together.",
        purpose: "Watch concatenation and String() do the same conversion the template above spells shorter.",
        codeSugar: `const wallet = {
  dollars: 2,
  toString() { return this.dollars + " dollars"; },
};
const name = "Ada";
console.log(\`hi \${name}, you have \${wallet}\`);
// -> hi Ada, you have 2 dollars`,
        code: `var wallet = {
  dollars: 2,
  toString: function () { return this.dollars + " dollars"; }
};
var name = "Ada";
console.log("hi " + name + ", you have " + String(wallet));
// -> hi Ada, you have 2 dollars`,
        check: {
          q: "An object with toString returning \"2 dollars\" is embedded in a template literal. What appears?",
          options: ["2 dollars, the slot converts with the string hint, running toString","[object Object], templates never convert","The valueOf result, always","An error, objects cannot be embedded"],
          answer: 0,
          why: "Template slots stringify their value. For an object that means the string hint: toString first, the same conversion String(obj) performs.",
        },
      },
    ],

    starter: `// Exercise: classify(value1, value2)
// Return "strict" if === is true, "loose" if only == is true, else "none".
// Use only === and ==, no other comparisons.

function classify(value1, value2) {
  // your code here
  return "none";
}

console.log(classify(5, "5"));
console.log(classify(5, 5));
console.log(classify(null, undefined));
console.log(classify(0, false));`,

    exercise:
      "Write classify(v1, v2) that returns \"strict\" when v1 === v2, \"loose\" when v1 == v2 (but not ===), and \"none\" otherwise. Use only == and === comparisons.",

    notePrompt: "Derive [] == ![] one conversion at a time, and state when you would still choose === over ==.",

    noteTerms: ["coercion", "ToPrimitive", "valueOf", "toString", "property keys"],

    exerciseTask: "Write classify(v1, v2) returning \"strict\" when v1 === v2, \"loose\" when v1 == v2 but not ===, and \"none\" otherwise.",

    exerciseConstraints: [

      "Use only == and === comparisons.",

      "Check strict before loose.",

    ],

    exerciseDoneWhen: [

      "classify(1, 1) returns \"strict\".",

      "classify(1, \"1\") returns \"loose\" and classify(1, 2) returns \"none\".",

    ],

    solutions: [
      {
        title: "Strict vs loose classifier",
        note: "null == undefined is true but null === undefined is false, the classic loose-equality trap.",
        code: `function classify(value1, value2) {
  if (value1 === value2) { return "strict"; }
  if (value1 == value2) { return "loose"; }
  return "none";
}

console.log(classify(5, "5")); // -> loose
console.log(classify(5, 5)); // -> strict
console.log(classify(null, undefined)); // -> loose
console.log(classify(0, false)); // -> loose`,

      },
      {
        title: "Object keys are strings",
        note: "Any object used as a key is converted via ToPrimitive, which for a plain object means String(obj), \"[object Object]\".",
        code: `var obj = {};
var key = { name: "secret" };
obj[key] = 123;
console.log(obj["[object Object]"]); // 123
console.log(Object.keys(obj)); // ["[object Object]"]

var obj2 = {};
obj2[42] = "answer";
console.log(obj2["42"]); // "answer", number keys become strings too`,

      },
    ],
    checklist: [
      "Use === instead of == to avoid coercion",
      "Remember + coerces to string when either side is a string",
      "Property keys become strings or Symbols",
      "[] == ![] is true: ![] is false, [] converts to an empty string then 0, and false converts to 0",
      "A number key like obj[42] is stored as obj[\"42\"]",
      "ToPrimitive takes a hint: number and default (from +) try valueOf first on an ordinary object, string tries toString first",
    ],
    realTalk:
      "Coercion is not a bug, it follows the spec, the language specification: the written rules every engine implements. The bug is forgetting it happens. === removes the guesswork, and knowing that object keys become strings explains why a[b] = 123 never uses b as the key.",
    quiz: [
      {
        q: "What does 5 == \"5\" return?",
        options: ["true", "false", "undefined", "A syntax error"],
        answer: 0,
        why: "== coerces the string \"5\" to the number 5 before comparing, so the result is true.",
        tests: "== coerces, === does not",
      },
      {
        q: "What does 5 === \"5\" return?",
        options: ["true", "false", "undefined", "A syntax error"],
        answer: 1,
        why: "=== does not coerce. Number and string are different types, so the result is false.",
        tests: "== coerces, === does not",
      },
      {
        q: "What key does obj[{ name: \"x\" }] = 1 store under?",
        options: ["\"[object Object]\"", "\"name\"", "42", "The object itself"],
        answer: 0,
        why: "Object keys are strings. The object key is converted to \"[object Object]\" via ToPrimitive.",
        tests: "Property keys become strings or Symbols",
      },
      {
        q: "What does wallet + \"\" return when wallet.valueOf() returns 2?",
        options: ["\"2\"", "\"[object Object]\"", "\"2 dollars\"", "2"],
        answer: 0,
        why: "The + operator gives the default hint, which for an ordinary object like wallet tries valueOf first, the same order as the number hint. valueOf returns the primitive 2, so the concatenation gives \"2\", not the string hint result \"2 dollars\".",
        tests: "ToPrimitive: the hint chooses valueOf or toString first",
      },
      {
        q: "What is new String(\"\") == new String(\"\")?",
        options: [
          "true, both wrap an empty string",
          "false, two objects are different references",
          "true, == always converts objects to strings",
          "A TypeError",
        ],
        answer: 1,
        why: "== only converts when one side is a primitive. When both sides are objects it compares references, and two separately created wrappers are different objects.",
        tests: "== unwraps wrapper objects against primitives",
      },
      {
        q: "NaN == NaN, what does the loosest comparison say?",
        options: [
          "false, NaN is unequal to everything, even loosely",
          "true, == coerces both sides to the same NaN",
          "undefined, the comparison is meaningless",
          "An error",
        ],
        answer: 0,
        why: "Coercion cannot save a comparison with NaN: the lesson 1 rule applies to == as well. Only value !== value detects it.",
        tests: "NaN is the number that is not equal to itself",
      },
      {
        q: "wallet + 1 runs valueOf. What is this inside valueOf?",
        options: [
          "wallet, the engine calls it as wallet.valueOf()",
          "The number 1",
          "undefined in sloppy mode",
          "The string result",
        ],
        answer: 0,
        why: "ToPrimitive calls the method through the object, so the call-site rule hands this = wallet. That is why this.dollars reads the real property.",
        tests: "this is decided by the call site",
      },
    ],
  },
  {
    id: 8,
    title: "Arrays Without Magic",
    goal: "Write the loops behind map, filter, reduce and find, and the manual copy and append behind spread and push.",
    tier: 0,
    sugarReplaces: ".map .filter .find .reduce, spread [...]",
    intro:
      "Every array method you have used is a loop plus a callback, a function handed to another function; a method taking a callback like that is called higher-order. Writing the loop by hand shows the allocation, creating a new array in memory, the index, the early exit and the accumulator that the method hides, and appending is just one honest move: arr[arr.length] = value.",
    sugarPreview: {
      text: "In everyday code map, filter, reduce, find and spread transform arrays without hand-written loops. One spelling in the code: condition ? 1 : 0 is the ternary choice, picking 1 when the condition is truthy and 0 when it is falsy. The lesson below takes apart the loop inside each one.",
      code: `const usersToCheck = [{ name: "Ada", isActive: true }, { name: "Grace", isActive: false }, { name: "Edsger", isActive: true }];
const activeUserNames = usersToCheck.filter((userToCheck) => userToCheck.isActive).map((activeUser) => activeUser.name);
const firstActiveUser = usersToCheck.find((userToCheck) => userToCheck.isActive);
const activeUserCount = usersToCheck.reduce(
  (countSoFar, userToCheck) => countSoFar + (userToCheck.isActive ? 1 : 0),
  0
);
const copiedUsers = [...usersToCheck];
console.log(activeUserNames); // -> ["Ada", "Edsger"]
console.log(firstActiveUser.name); // -> Ada
console.log(activeUserCount); // -> 2
console.log(copiedUsers.length); // -> 3, new array, same user objects`,
    },
    concepts: [
      {
        heading: "A new array starts empty and grows by index",
        text: "Building a result array is two moves: create [], then append with arr[arr.length] = value. length is always one past the last index, so assigning there appends. That is the real push, and it is the only append this course needs.",
        purpose: "Watch an empty array grow one honest index at a time.",
        code: `var doubledNumbers = [];
var numbersToDouble = [1, 2, 3, 4];
for (var i = 0; i < numbersToDouble.length; i = i + 1) {
  doubledNumbers[doubledNumbers.length] = numbersToDouble[i] * 2;
}
console.log(doubledNumbers); // -> [2, 4, 6, 8]
console.log(doubledNumbers.length); // -> 4, grew with every write`,
      },
      {
        heading: "A manual copy builds a new shell with the same elements",
        text: "Copying an array by hand allocates a new array, then appends each element from the original. Primitive elements copy as values. An element that is an object copies as a reference, so the new shell still shares that nested object.",
        purpose: "Watch a hand-written copy get a new shell while its nested object stays shared.",
        code: `var sharedBranch = { count: 1 };
var originalList = [sharedBranch];
var copiedList = [];
for (var i = 0; i < originalList.length; i = i + 1) {
  copiedList[copiedList.length] = originalList[i];
}
copiedList[0].count = 2;
console.log(copiedList === originalList); // -> false, new shell
console.log(originalList[0].count); // -> 2, same branch`,
      },
      {
        heading: "The sugar you'll meet: spread copies the shell",
        text: "[...arr] builds a new array holding the same elements: a shallow copy, lesson 16's shell. The shell is new, but an element that is itself an object is the same branch in both arrays, so writing through the copy is visible in the original.",
        purpose: "Watch the manual copy from the last concept do the same job spread spells shorter.",
        codeSugar: `const sharedBranch = { count: 1 };
const originalList = [sharedBranch];
const copiedList = [...originalList];
copiedList[0].count = 2;
console.log(copiedList === originalList); // -> false, new shell
console.log(originalList[0].count); // -> 2, same branch`,
        code: `var sharedBranch = { count: 1 };
var originalList = [sharedBranch];
var copiedList = [];
for (var i = 0; i < originalList.length; i = i + 1) {
  copiedList[copiedList.length] = originalList[i];
}
copiedList[0].count = 2;
console.log(copiedList === originalList); // -> false, new shell
console.log(originalList[0].count); // -> 2, same branch`,
        sugarMap: [
          { sugar: "[...originalList]", real: "a new [] plus a loop appending each element" },
        ],
        check: {
          q: "You meet const copy = [...items]; copy[0].count = 2;, what happens to items[0].count?",
          options: ["It becomes 2, the shell is new but the object inside is shared","It stays 1, spread deep-copies every element","items is emptied into copy","An error, arrays cannot be spread"],
          answer: 0,
          why: "Spread allocates a new array and copies the elements across. An element that is an object is copied by reference, so both shells hold the same branch, the shallow copy lesson 16 names.",
        },
      },
      {
        heading: "The sugar you'll meet: push appends at length",
        text: "arr.push(value) is arr[arr.length] = value with the index arithmetic hidden. It writes into the array it is called on, so push on a copy never touches the original array. Where does push itself live? Array is the built-in constructor function for arrays, and Array.prototype is its prototype property, the shared object lesson 3 pointed at and lesson 5 explained: every array links to Array.prototype, and the array methods, push, map, filter and the rest, are stored there once. copy.push therefore misses on copy itself, follows copy's prototype link, and finds push on Array.prototype, which is why a brand-new [] can push before anyone writes anything onto it.",
        purpose: "Watch the length write do push's job, and push itself live on Array.prototype, not on the copy.",
        codeSugar: `const copy = [5, 12, 8];
copy.push(99);
console.log(copy); // -> [5, 12, 8, 99]
console.log(copy.length); // -> 4`,
        code: `var copy = [5, 12, 8];
copy[copy.length] = 99;
console.log(copy); // -> [5, 12, 8, 99]
console.log(copy.length); // -> 4
console.log(copy.hasOwnProperty("push")); // -> false, not on copy
console.log(Array.prototype.hasOwnProperty("push")); // -> true, shared`,
        sugarMap: [
          { sugar: "copy.push(99)", real: "copy[copy.length] = 99" },
        ],
        check: {
          q: "You meet const copy = [...items]; copy.push(x);, what happens to items?",
          options: ["Nothing, spread built a new array and push wrote into the copy","items gains x too, spread copies the reference","items is emptied into copy","An error, arrays cannot be spread"],
          answer: 0,
          why: "Spread built a new shell, and push writes at copy[copy.length], a different array from items. Only a nested object inside would still be shared.",
        },
      },
      {
        heading: "The sugar you'll meet: find returns the element",
        text: "arr.find(fn) is the early-exit loop: it tests each element and returns the first one the callback accepts, the element itself, not its position. If nothing passes, it returns undefined.",
        purpose: "Watch the loop stop at the first match and hand back the element.",
        codeSugar: `const nums = [5, 12, 8];
const firstNumberOverTen = nums.find((n) => n > 10);
console.log(firstNumberOverTen); // -> 12, the element itself
console.log(nums.find((n) => n > 99)); // -> undefined, no match`,
        code: `var nums = [5, 12, 8];
var firstNumberOverTen = undefined;
for (var i = 0; i < nums.length; i = i + 1) {
  if (nums[i] > 10) { firstNumberOverTen = nums[i]; break; }
}
console.log(firstNumberOverTen); // -> 12, the element itself`,
        sugarMap: [
          { sugar: "nums.find((n) => n > 10)", real: "a loop that breaks at the first match and keeps the element" },
        ],
        check: {
          q: "You meet users.find((u) => u.active) in real code. What loop is that?",
          options: ["Walk users, stop at the first active one, return that user object","Walk all users and return every active one in a new array","Return the position of the first active user","Remove inactive users from users in place"],
          answer: 0,
          why: "find is the early-exit loop: the first element the callback accepts is returned as itself, and the walk stops there.",
        },
      },
      {
        heading: "map is a loop that allocates a new array",
        text: "map's contract, written by hand: loop over every index, call the function with (value, index, array), and append the result to a new array of the same length. The input is untouched; that creation of a new array in memory is the allocation, visible because you wrote it.",
        purpose: "Watch the callback receive value and index, and the input stay unchanged.",
        code: `function map(array, transform) {
  var mappedValues = [];
  for (var i = 0; i < array.length; i = i + 1) {
    mappedValues[mappedValues.length] = transform(array[i], i, array);
  }
  return mappedValues;
}
var names = ["ada", "grace"];
var tagged = map(names, function (name, index) {
  return index + ":" + name;
});
console.log(tagged); // -> ["0:ada", "1:grace"]
console.log(names); // -> ["ada", "grace"], untouched`,
      },
      {
        heading: "filter is a loop with an if",
        text: "filter's contract: the same loop, but the callback decides whether the value enters the new array. No magic in what gets kept: the if does it, and skipping is just not appending.",
        purpose: "Watch the if decide membership while both arrays stay independent.",
        code: `function filter(array, shouldKeep) {
  var keptValues = [];
  for (var i = 0; i < array.length; i = i + 1) {
    if (shouldKeep(array[i], i, array)) {
      keptValues[keptValues.length] = array[i];
    }
  }
  return keptValues;
}
var kept = filter([1, 2, 3, 4], function (number) {
  return number > 2;
});
console.log(kept); // -> [3, 4]`,
      },
      {
        heading: "reduce carries an accumulator",
        text: "reduce's contract: start from an initial value, then for each element the callback receives the accumulator and the value, and returns the next accumulator. The final accumulator is the result; the loop just threads one value through.",
        purpose: "Watch one value travel through the loop, changing at every step.",
        code: `function reduce(array, combine, initial) {
  var acc = initial;
  for (var i = 0; i < array.length; i = i + 1) {
    acc = combine(acc, array[i], i, array);
  }
  return acc;
}
var total = reduce([1, 2, 3, 4], function (acc, n) {
  return acc + n;
}, 0);
console.log(total); // -> 10`,
      },
      {
        heading: "Early return is the exit a method hides",
        text: "A loop can stop the moment it finds what it needs: return from inside. That is how a hand-written indexOf, find the position of a value or -1 when absent, works. map, filter and reduce must visit every index by contract, so among them the early exit is something only your own loop can do.",
        purpose: "Watch the loop stop at the first match and return the index.",
        code: `function indexOf(array, valueToFind) {
  for (var i = 0; i < array.length; i = i + 1) {
    if (array[i] === valueToFind) {
      return i; // early exit, nothing after this runs
    }
  }
  return -1;
}
console.log(indexOf(["a", "b", "c"], "b")); // -> 1
console.log(indexOf(["a", "b", "c"], "z")); // -> -1, the loop finished`,
        check: {
          q: "indexOf([\"a\", \"b\", \"c\"], \"b\"), how many comparisons run before the return?",
          options: ["Two, the loop exits at the first match","Three, the array is always fully walked","One, strings compare instantly","Zero, indexOf is built in"],
          answer: 0,
          why: "The early return fires when i is 1, after two comparisons. A full walk would run three: writing the loop makes the exit visible and controllable.",
        },
      },
      {
        heading: "The sugar you'll meet: names.map(transform)",
        text: "In real code the method hangs off the array itself: the array is the receiver before the dot, and the callback is the argument. names.map(transform) is this lesson's map(names, transform) with the array moved in front. The contract is unchanged: a new array, same length, input untouched.",
        purpose: "Watch the standalone loop do the same job the receiver spelling above hides.",
        codeSugar: `const names = ["ada", "grace", "edsger"];
const taggedNames = names.map((name, index) => index + ":" + name);
console.log(taggedNames); // -> ["0:ada", "1:grace", "2:edsger"]`,
        code: `function map(array, transform) {
  var mappedValues = [];
  for (var i = 0; i < array.length; i = i + 1) {
    mappedValues[mappedValues.length] = transform(array[i], i, array);
  }
  return mappedValues;
}
var names = ["ada", "grace", "edsger"];
console.log(map(names, function (name, index) {
  return index + ":" + name;
})); // -> ["0:ada", "1:grace", "2:edsger"]`,
        sugarMap: [
          { sugar: "names.map(transform)", real: "map(names, transform), the array moved in front of the dot" },
        ],
        check: {
          q: "You meet users.map((u) => u.name) in real code. What loop is that?",
          options: ["Walk users, collect each callback result into a new array of the same length","Replace each user in users with their name, in place","Walk users and stop at the first user with a name","Convert users into an object keyed by name"],
          answer: 0,
          why: "The receiver spelling hides the same loop: every element is transformed, results are collected into a new array, the original is untouched.",
        },
      },
      {
        heading: "The sugar you'll meet: names.filter(shouldKeep)",
        text: "names.filter(shouldKeep) is this lesson's filter(names, shouldKeep) with the array as receiver. The contract is unchanged: every element is tested, passing elements are collected into a new array, and the original keeps all of its elements. The test uses a string fact: a string has a built-in length property counting its characters, so name.length > 3 keeps names longer than three characters.",
        purpose: "Watch the standalone loop do the same job the receiver spelling above hides.",
        codeSugar: `const names = ["ada", "grace", "edsger"];
const longNames = names.filter((name) => name.length > 3);
console.log(longNames); // -> ["grace", "edsger"]`,
        code: `function filter(array, shouldKeep) {
  var keptValues = [];
  for (var i = 0; i < array.length; i = i + 1) {
    if (shouldKeep(array[i])) {
      keptValues[keptValues.length] = array[i];
    }
  }
  return keptValues;
}
var names = ["ada", "grace", "edsger"];
console.log(filter(names, function (name) {
  return name.length > 3;
})); // -> ["grace", "edsger"]`,
        sugarMap: [
          { sugar: "names.filter(shouldKeep)", real: "filter(names, shouldKeep), the if inside decides membership" },
        ],
        check: {
          q: "You meet users.filter((u) => u.active) in real code. What loop is that?",
          options: ["Walk users, keep each element the callback accepts, return a new array","Remove inactive users from users in place","Walk users and stop at the first active one","Convert users into an object"],
          answer: 0,
          why: "The receiver spelling hides the same loop: every element is tested, passing elements are collected into a new array, the original is untouched.",
        },
      },
      {
        heading: "The sugar you'll meet: nums.reduce(combine, initial)",
        text: "nums.reduce(combine, initial) is this lesson's reduce(nums, combine, initial) with the array as receiver. The contract is unchanged: the accumulator starts at initial, each callback returns the next accumulator, and the final accumulator is the result.",
        purpose: "Watch the standalone loop do the same job the receiver spelling above hides.",
        codeSugar: `const total = [1, 2, 3].reduce((sum, number) => sum + number, 0);
console.log(total); // -> 6`,
        code: `function reduce(array, combine, initial) {
  var acc = initial;
  for (var i = 0; i < array.length; i = i + 1) {
    acc = combine(acc, array[i]);
  }
  return acc;
}
console.log(reduce([1, 2, 3], function (sum, number) {
  return sum + number;
}, 0)); // -> 6`,
        sugarMap: [
          { sugar: "[1, 2, 3].reduce(combine, 0)", real: "reduce([1, 2, 3], combine, 0), one accumulator threaded through" },
        ],
        check: {
          q: "You meet orders.reduce((sum, order) => sum + order.total, 0) in real code. What loop is that?",
          options: ["Start sum at 0, thread it through every order, return the final sum","Return a new array of order totals","Stop at the first order with a total","Add a total property to every order"],
          answer: 0,
          why: "The receiver spelling hides the accumulator loop: each callback receives the running sum and one order, and returns the next sum.",
        },
      },
    ],

    starter: `// Exercise: implement map, filter and reduce with for loops only.
// Do not call the built-in array methods.

function map(array, fn) {
  var out = [];
  // your loop here
  return out;
}

function filter(array, fn) {
  var out = [];
  // your loop here
  return out;
}

function reduce(array, fn, initial) {
  var acc = initial;
  // your loop here
  return acc;
}

console.log(map([1, 2, 3], function (x) { return x * 2; }));
console.log(filter([1, 2, 3, 4], function (x) { return x > 2; }));
console.log(reduce([1, 2, 3], function (acc, x) { return acc + x; }, 0));`,

    exercise:
      "Implement map, filter and reduce from scratch using only for(;;) and var. Pass value, index and the original array to the callbacks. Do not call the built-in higher-order methods.",

    notePrompt: "For map, filter, reduce and find: what does each loop allocate, what does the callback receive, and which one can stop early?",

    noteTerms: ["accumulator", "early exit", "receiver", "spread copy", "push"],

    exerciseTask: "Implement map, filter and reduce from scratch with loops.",

    exerciseConstraints: [

      "Use only for(;;) and var.",

      "Pass value, index and the original array to the callbacks.",

      "Do not call the built-in higher-order methods.",

    ],

    exerciseDoneWhen: [

      "map returns a new array of transformed values, input untouched.",

      "filter returns only the values the callback accepts.",

      "reduce threads the accumulator to the final result.",

    ],
    solutions: [
      {
        title: "map, filter and reduce",
        note: "reduce calls the callback with the accumulator first, then the value, index and array, exactly like the built-in.",
        code: `function map(array, fn) {
  var out = [];
  for (var i = 0; i < array.length; i = i + 1) {
    out[out.length] = fn(array[i], i, array);
  }
  return out;
}

function filter(array, fn) {
  var out = [];
  for (var i = 0; i < array.length; i = i + 1) {
    if (fn(array[i], i, array)) {
      out[out.length] = array[i];
    }
  }
  return out;
}

function reduce(array, fn, initial) {
  var acc = initial;
  for (var i = 0; i < array.length; i = i + 1) {
    acc = fn(acc, array[i], i, array);
  }
  return acc;
}

console.log(map([1, 2, 3], function (x) { return x * 2; })); // -> [2, 4, 6]
console.log(filter([1, 2, 3, 4], function (x) { return x > 2; })); // -> [3, 4]
console.log(reduce([1, 2, 3, 4], function (acc, x) { return acc + x; }, 0)); // -> 10`,

      },
      {
        title: "Manual slice and indexOf",
        note: "Both are loops. slice copies a range; indexOf returns on the first match and -1 otherwise.",
        code: `function slice(array, start, end) {
  var out = [];
  var stop = end === undefined ? array.length : end;
  for (var i = start; i < stop; i = i + 1) {
    out[out.length] = array[i];
  }
  return out;
}

function indexOf(array, value) {
  for (var i = 0; i < array.length; i = i + 1) {
    if (array[i] === value) { return i; }
  }
  return -1;
}

console.log(slice([1, 2, 3, 4, 5], 1, 4)); // -> [2, 3, 4]
console.log(indexOf(["a", "b", "c"], "b")); // -> 1
console.log(indexOf(["a", "b", "c"], "z")); // -> -1`,
      },
    ],
    checklist: [
      "Write the loop yourself",
      "Append with array[array.length]",
      "Pass value, index and array to callbacks",
      "Return a new array when the input should not change",
      "Use an accumulator for reduce",
      "Spread copies the shell; nested objects stay shared",
      "push appends at arr[arr.length]; find returns the element, not the index",
      "Receiver spelling: names.map(fn) is map(names, fn) with the array in front",
    ],
    realTalk:
      "Every array method you have used is the loop in this lesson plus a callback. Knowing the loop means you can reason about allocation and early exit instead of guessing.",
    quiz: [
      {
        q: "What does map return?",
        options: ["The original array", "A new array of the same length", "The last value", "undefined"],
        answer: 1,
        why: "map allocates a new array and writes the callback result at each index.",
        tests: "map is a loop that allocates a new array",
      },
      {
        q: "What does arr[arr.length] = x do?",
        options: ["Overwrites the last item", "Appends x", "Throws an error", "Removes the last item"],
        answer: 1,
        why: "The length is one past the last index, so assigning there appends and grows length.",
        tests: "A new array starts empty and grows by index",
      },
      {
        q: "Why write the loop manually?",
        options: ["It is always faster", "You can see the allocation and control the exit", "It makes code shorter", "Built-in methods are deprecated"],
        answer: 1,
        why: "The loop makes the work visible: how many passes, what is allocated, and when you stop.",
        tests: "Early return is the exit a method hides",
      },
      {
        q: "var copy = arr; (arr is an array). copy[0] = 99; What is arr[0]?",
        options: [
          "99, = copied the reference, so two names share one array",
          "The old value, copy received a duplicate",
          "undefined, copy broke arr",
          "An error, arrays cannot be aliased",
        ],
        answer: 0,
        why: "Arrays are objects: = copied the reference, so copy and arr are two names for one array, the lesson 1 rule, now with brackets.",
        tests: "= copies the reference for objects and arrays",
      },
      {
        q: "var arr = []; arr.push(1), where does push come from?",
        options: [
          "Array.prototype, reached through arr's prototype chain",
          "arr owns its own copy of push",
          "The global object",
          "push is syntax, not a function",
        ],
        answer: 0,
        why: "arr starts empty, yet push works: it lives on Array.prototype, shared by every array, the lesson 5 chain, with Array.prototype as the link.",
        tests: "Prototype methods are shared, not copied",
      },
    ],
  },
  {
    id: 9,
    title: "Global Pollution & Strict Mode",
    goal: "See how accidental globals are created, and how \"use strict\" fails fast.",
    tier: 1,
    sugarReplaces: "automatic strict mode in modules",
    intro:
      "In sloppy mode, the default, assigning to a name that was never declared creates a property on the global object. A typo becomes a working global and nothing points at the mistake. \"use strict\" changes that trade: the same assignment throws at its own line, per file or per function.",
    sugarPreview: {
      text: "In everyday code modules are automatically strict, so an accidental assignment to an undeclared name throws instead of creating a global. export marks saveSettings as a name other module files can import, load and use; lesson 15 builds import and export in full. The lesson below takes apart that silent-global bug.",
      code: `// settings.js, an ES module: strict mode is automatic
export function saveSettings(settingsToSave) {
  savedSettings = settingsToSave; // typo: savedSettings was never declared
}

// Calling saveSettings(...) throws ReferenceError.
// No silent global is created.`,
    },
    concepts: [
      {
        heading: "The typo becomes a real global",
        text: "greetign = {} (misspelled) runs without complaint: with no var anywhere, the assignment walks out and creates a property on the global object. The intended greeting stays undefined, and nothing points at the mistake.",
        purpose: "Watch a typo succeed quietly, and the real name stay empty.",
        code: `var greeting; // the intended name
greetign = {}; // the typo, no var anywhere

console.log(typeof greeting); // -> undefined, never assigned
console.log(typeof greetign); // -> object, the typo became a real global
console.log(greetign === globalThis.greetign); // -> true, it landed on the global object`,
        diagram: "global-leak",
        diagramTitle: "The typo lands on the global object",
        diagramCaption: "greeting was declared but never assigned. The typo greetign has no declaration anywhere, so the assignment creates it as a property of the global object.",
        diagramLabels: ["declared: greeting (undefined)", "global object: greetign", "greetign === globalThis.greetign"],
      },
      {
        heading: "\"use strict\" turns the silent global into an error",
        text: "\"use strict\" at the top of a file or function changes the rules: assigning to an undeclared name throws a ReferenceError at that line instead of creating a global. The mistake is caught where it happens.",
        purpose: "Watch strict mode stop the typo before it lands.",
        code: `"use strict";

var greeting;
try {
  greetign = {}; // undeclared, strict mode refuses
} catch (err) {
  greeting = {}; // the fix: declare what you meant
  console.log(err.name); // -> ReferenceError
}

console.log(typeof greeting); // -> object, declared this time
console.log(typeof globalThis.greetign); // -> undefined, no global was created`,
        check: {
          q: "Under \"use strict\", what does greetign = {} do?",
          options: ["Creates a global object like before","Throws a ReferenceError at that line","Assigns to the nearest declared name","Silently does nothing"],
          answer: 1,
          why: "Strict mode forbids implicit globals: the assignment throws immediately, so the typo is caught where it happens instead of polluting the run.",
        },
      },
      {
        heading: "Strict mode is per file or per function",
        text: "\"use strict\" is a directive, not a global switch: at the top of a file it governs that file's code; at the top of a function body it governs just that function. Sloppy code around it stays sloppy.",
        purpose: "Watch the same undeclared assignment leak in the sloppy neighbor and throw in the strict function.",
        code: `function leakInSloppyMode() {
  leakedGlobal = "sloppy"; // creates a global
  return leakedGlobal;
}

function tryLeakInStrictMode() {
  "use strict";
  try {
    strictLeakAttempt = "strict"; // undeclared, strict mode refuses
  } catch (errorCaught) {
    return errorCaught.name;
  }
}

console.log(leakInSloppyMode() === globalThis.leakedGlobal); // -> true, the leak is real
console.log(tryLeakInStrictMode()); // -> ReferenceError
console.log(typeof globalThis.strictLeakAttempt); // -> undefined, no global was created`,
      },
      {
        heading: "A bare call's this is the global object: until strict mode",
        text: "Lesson 4's call-site rule left a bare call's this without a home and said \"undefined in strict mode\", sloppy mode fills that home with the global object. So an ordinary function call is one more route to global state: through this, the body can read and write globals with no name passed in. Strict mode hands back undefined instead, closing the path.",
        purpose: "Watch a bare call's this change home when strict mode is on.",
        code: `function bareCall() {
  return this === globalThis; // sloppy mode: a bare call shares the global object
}
console.log(bareCall()); // -> true, this is the global object

function strictCall() {
  "use strict";
  return this === undefined; // strict mode: a bare call has no this at all
}
console.log(strictCall()); // -> true, undefined, not the global object`,
        check: {
          q: "Under sloppy mode, what does a bare call hand this?",
          options: [
            "The global object, the same one loose assignment lands on",
            "undefined, a bare call always has no this",
            "The function itself",
            "null",
          ],
          answer: 0,
          why: "Sloppy mode fills a bare call's missing this with the global object, lesson 4's \"no home\" only holds under strict mode.",
        },
      },
      {
        heading: "The sugar you'll meet: modules are strict automatically",
        sugarMap: [
          { sugar: "export function saveSettings(...) in a module file", real: "the same function under a hand-written \"use strict\"; directive" },
        ],
        text: "An ES module does not need a directive: module code is strict automatically, and class bodies are strict too: code inside class { ... }, the lesson 5 spelling, also runs under strict rules even in a sloppy file. The explicit directive below is the same rule spelled by hand for a script or function.",
        purpose: "Watch the explicit directive do the job a module gets automatically.",
        codeSugar: `// settings.js, an ES module
export function saveSettings(settingsToSave) {
  savedSettings = settingsToSave; // ReferenceError when called
}`,
        code: `"use strict";

function saveSettings(settingsToSave) {
  try {
    savedSettings = settingsToSave;
  } catch (errorCaught) {
    console.log(errorCaught.name); // -> ReferenceError
  }
}
saveSettings({ theme: "dark" });
console.log(typeof globalThis.savedSettings); // -> undefined, no global was created`,
        check: {
          q: "Why does an ES module throw on an undeclared assignment even without a directive?",
          options: [
            "Modules are strict automatically",
            "Import statements declare every name",
            "Modules cannot assign variables",
            "The browser adds a global declaration"
          ],
          answer: 0,
          why: "Module code runs in strict mode automatically, so the explicit directive is only needed in scripts and functions.",
        },
      },
    ],

    starter: `// Exercise: assign safely under strict mode, then show the throw.
// safeSet assigns to a declared local variable and returns it.
// attemptUndeclaredAssignment tries the undeclared assignment for real,
// catches the error, and returns the error's name.

function safeSet(valueToAssign) {
  'use strict';
  // your code here: assign valueToAssign to a declared local variable and return it
}

function attemptUndeclaredAssignment() {
  'use strict';
  // your code here: in a try block, assign to undeclaredTargetAttempt
  // (declared nowhere), catch the error, and return its name
}

var target = safeSet(42);
console.log(target); // should be 42
console.log(attemptUndeclaredAssignment()); // should be ReferenceError
console.log(typeof globalThis.undeclaredTargetAttempt); // should be undefined`,

    exercise:
      "Write safeSet(valueToAssign) running under 'use strict': assign to a declared local variable and return it. Then write attemptUndeclaredAssignment(), also strict, that really assigns to the undeclared name undeclaredTargetAttempt inside a try block, catches the ReferenceError, and returns the error's name, so the throw is shown and no global is created.",

    notePrompt: "How does a typo become a real global in sloppy mode, and what exactly does \"use strict\" change about that path?",

    noteTerms: ["implicit global", "\"use strict\"", "ReferenceError", "bare call this"],

    exerciseTask: "Write safeSet(valueToAssign) assigning to a declared local under 'use strict', and attemptUndeclaredAssignment() showing the strict throw.",

    exerciseConstraints: [

      "Put 'use strict' where it governs both functions.",

      "attemptUndeclaredAssignment must really assign to undeclaredTargetAttempt, declared nowhere, and catch the error.",

    ],

    exerciseDoneWhen: [

      "safeSet(42) returns 42 from a declared local variable.",

      "attemptUndeclaredAssignment() returns ReferenceError and globalThis.undeclaredTargetAttempt stays undefined.",

    ],
    solutions: [
      {
        title: "Strict mode rejects accidental globals",
        note: "safeSet assigns to a declared local, so it works. attemptUndeclaredAssignment really assigns to an undeclared name under 'use strict', so it throws a ReferenceError instead of silently creating a global.",
        code: `function safeSet(valueToAssign) {
  'use strict';
  var declaredTarget;
  declaredTarget = valueToAssign;
  return declaredTarget;
}

function attemptUndeclaredAssignment() {
  'use strict';
  try {
    undeclaredTargetAttempt = 99; // declared nowhere, strict mode refuses
  } catch (errorCaught) {
    return errorCaught.name;
  }
}

var target = safeSet(42);
console.log(target); // -> 42
console.log(attemptUndeclaredAssignment()); // -> ReferenceError
console.log(typeof globalThis.undeclaredTargetAttempt); // -> undefined, no global was created`,

      },
    ],
    checklist: [
      "Put \"use strict\" at the top of files and functions",
      "Never assign to an undeclared identifier",
      "Declare every binding with var before assigning",
      "Strict mode turns silent globals into loud ReferenceErrors",
    ],
    realTalk:
      "A typo like greetign = {} does not fail, it creates a global and your real greeting stays undefined. \"use strict\" makes the engine fail fast so you catch the mistake at the first line, not three screens later.",
    quiz: [
      {
        q: "What does y = 10 do in sloppy mode without var?",
        options: ["Throws an error", "Creates a property on the global object", "Creates a local variable", "Does nothing"],
        answer: 1,
        why: "In sloppy mode, assigning to an undeclared identifier creates a property on the global object.",
        tests: "The typo becomes a real global",
      },
      {
        q: "What does \"use strict\" do to undeclared assignments?",
        options: ["Allows them", "Throws a ReferenceError", "Ignores them", "Creates a local variable"],
        answer: 1,
        why: "Strict mode forbids implicit globals, the assignment throws immediately.",
        tests: "\"use strict\" turns the silent global into an error",
      },
      {
        q: "function warm() { var heat = 40; }, what does globalThis.heat read afterwards?",
        options: [
          "undefined, var inside a function stays in the function",
          "40, var always creates globals",
          "40 until the function runs again",
          "An error",
        ],
        answer: 0,
        why: "var gives heat to the function scope only. The lesson 1 leak needs a missing var, with var declared, nothing reaches the global object.",
        tests: "Only functions create a scope for var",
      },
    ],
  },
  {
    id: 10,
    title: "Event Loop: Stack, Timer System, Queue",
    goal: "Understand why setTimeout in a for(var) loop prints 3 3 3, and why code labelled First and Third runs before the timer callback labelled Second.",
    tier: 0,
    sugarReplaces: "for (let i) with timers",
    intro:
      "JavaScript executes one stack at a time. Statements run in order, functions push and pop, and setTimeout never jumps the line: its callback is queued and waits until the stack is empty. The loop-and-timer surprises are all one rule plus one shared var binding.",
    sugarPreview: {
      text: "In everyday code for (let i ...) with setTimeout schedules one callback per index, and the lesson below takes apart the stack, timer system and queue that order them.",
      code: `for (let scheduledIndex = 0; scheduledIndex < 2; scheduledIndex++) {
  setTimeout(() => console.log("timer " + scheduledIndex), 0);
}
console.log("sync");
// -> sync
// -> timer 0
// -> timer 1`,
    },
    concepts: [
      {
        heading: "JavaScript runs one stack at a time",
        text: "JavaScript is single-threaded for your code: the engine executes one thing at a time on the call stack. Statements run top to bottom, a function call pushes a frame, one call's entry holding its locals and where to resume, returning pops it, and nothing interleaves while that stack is busy.",
        purpose: "Watch nested function calls push, run and pop in order.",
        code: `function inner() {
  console.log("inner runs"); // -> inner runs
}
function outer() {
  console.log("outer starts"); // -> outer starts
  inner();
  console.log("outer resumes"); // -> outer resumes
}
outer();
console.log("stack empty"); // -> stack empty`,
      },
      {
        heading: "setTimeout queues work for when the stack is empty",
        text: "setTimeout does not run the function after exactly 0ms. It hands the callback to the timer system, and when the stack empties, the event loop moves the callback onto the stack. Eligible timer callbacks wait in the task queue, the line of queued jobs; each such timer job is often called a macrotask, the name lesson 12 contrasts with microtask jobs. The wait is until the stack is free, not a precise delay.",
        purpose: "Watch the queued callback land after all synchronous code, whatever the delay.",
        code: `console.log("start");

setTimeout(function () {
  console.log("queued, the stack was empty");
}, 0);

console.log("end");
// -> start
// -> end
// -> queued, the stack was empty`,
        diagram: "event-loop",
        diagramTitle: "Timer callback waits for an empty stack",
        diagramCaption: "setTimeout registers the callback with the timer system. It queues as a task and runs on the stack only after the synchronous code finishes, so start and end print first.",
        diagramLabels: ["call stack: sync code runs", "timer system: waits for delay", "task queue: callback eligible", "call stack: callback runs"],
        check: {
          q: "When does a setTimeout(fn, 0) callback actually run?",
          options: ["After 0 milliseconds, precisely","When the call stack is empty","In parallel with the stack","Only on the next user click"],
          answer: 1,
          why: "The callback is queued and waits for the stack to empty. 0 is a minimum suggestion, not a precise schedule.",
        },
      },
      {
        heading: "var in a loop is one binding for every timer",
        text: "The for loop's var is created once. The loop's finish line is guaranteed: setTimeout only queues the callback, and queued callbacks wait until the stack empties (the rule the previous concept taught), so the loop always finishes first. By the time a queued callback runs, the one shared binding i holds 3, all three queued callbacks read that one binding, so they all print 3.",
        purpose: "Watch three queued callbacks all read the loop's final value.",
        code: `for (var i = 0; i < 3; i = i + 1) {
  setTimeout(function () {
    console.log("i = " + i);
  }, 0);
}
console.log("done");
// -> done
// -> i = 3
// -> i = 3
// -> i = 3, one binding, read after the loop`,
      },
      {
        heading: "An IIFE freezes the value before queueing",
        text: "Capturing i with an IIFE creates a fresh binding per iteration while the loop is still running. The timer's callback closes over its own capturedIndex, so each queued print gets its own number.",
        purpose: "Watch three timers each deliver their own number.",
        code: `for (var i = 0; i < 3; i = i + 1) {
  (function (capturedIndex) {
    setTimeout(function () {
      console.log("capturedIndex = " + capturedIndex);
    }, 0);
  })(i);
}
console.log("done");
// -> done
// -> capturedIndex = 0
// -> capturedIndex = 1
// -> capturedIndex = 2`,
        check: {
          q: "Why does the IIFE version print 0, 1, 2 from the queue?",
          options: ["Each iteration froze its own capturedIndex while the loop was still running","The timers fire in value order by luck","capturedIndex re-reads i when the callback runs","setTimeout copies the closure"],
          answer: 0,
          why: "The IIFE runs during the loop, creating a fresh capturedIndex per iteration. By queue time each callback has its own binding, the lesson 2 capture, applied to timers.",
        },
      },
      {
        heading: "The sugar you'll meet: for (let i) with timers",
        sugarMap: [
          { sugar: "for (let i = 0; i < 3; i = i + 1) { setTimeout(...) }", real: "a var loop plus an IIFE freezing each i before queueing" },
        ],
        text: "Modern loop code writes for (let i = 0; ...) and the timers just work: let creates a fresh i binding per iteration (lesson 2), so each queued callback closes over its own number, the IIFE freeze, spelled into the loop. The queueing is unchanged: sync code first, timer callbacks after, in the order they were queued.",
        purpose: "Watch the IIFE freeze do by hand what for (let i) does automatically.",
        codeSugar: `for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log("i = " + i), 0);
}
console.log("done");
// -> done
// -> i = 0
// -> i = 1
// -> i = 2`,
        code: `for (var i = 0; i < 3; i = i + 1) {
  (function (capturedIndex) {
    setTimeout(function () {
      console.log("i = " + capturedIndex);
    }, 0);
  })(i);
}
console.log("done");
// -> done
// -> i = 0
// -> i = 1
// -> i = 2`,
        check: {
          q: "Timers queued in for (let i = 0; i < 3; i++) print 0, 1, 2. Timers queued in the var version print 3, 3, 3. Why?",
          options: ["let gives each iteration its own binding; var shares one binding the loop leaves at 3","let timers run faster","var callbacks run before the loop ends","let copies the timer queue"],
          answer: 0,
          why: "The queue delivers callbacks after the loop. With var they all read the one shared binding, now 3; with let each reads its own frozen binding.",
        },
      },
    ],

    starter: `// Exercise: predict the order, then explain it.
// These three statements run in what order?

console.log("A");
setTimeout(function () { console.log("B"); }, 0);
console.log("C");

// Write your predicted order below:
// 1. ?
// 2. ?
// 3. ?`,

    exercise:
      "Predict the output order of the starter code. Then wrap a setTimeout in a for(var i) loop and explain why all three callbacks print the same i.",

    notePrompt: "Why does sync code always beat a zero-delay timer, and why do loop timers share one var binding?",

    noteTerms: ["call stack", "task queue", "timer system", "shared binding", "IIFE capture"],

    exerciseTask: "Predict the output order of the starter code, then wrap a setTimeout in a for(var i) loop.",

    exerciseConstraints: [

      "Explain why all three callbacks print the same i.",

      "Keep the var loop as written; the bug is the lesson.",

    ],

    exerciseDoneWhen: [

      "Your predicted order matches the run.",

      "Your explanation names the one shared binding the timers read after the loop.",

    ],
    solutions: [
      {
        title: "Event loop order",
        note: "Synchronous code runs first, then macrotasks (timers) from the queue once the stack is empty.",
        code: `console.log("First"); // -> First

setTimeout(function () {
  console.log("Second"); // -> Second
}, 0);

console.log("Third"); // -> Third`,

      },
      {
        title: "setTimeout in for(var): capture with IIFE",
        note: "Each IIFE call creates a fresh j binding, so each timer closure reads its own number instead of the shared i.",
        code: `for (var i = 0; i < 3; i = i + 1) {
  (function (j) {
    setTimeout(function () {
      console.log("i = " + j); // -> i = 0 / i = 1 / i = 2
    }, 0);
  })(i);
}

console.log("done"); // -> done
// Prints: done, then i = 0, i = 1, i = 2`,

      },
    ],
    checklist: [
      "JavaScript is single-threaded, one call stack",
      "setTimeout callbacks go to the task queue, not the stack",
      "A queued task runs only when the stack is empty",
      "var in a for loop is one binding shared by all iterations",
      "Capture loop values with an IIFE when using timers",
    ],
    realTalk:
      "The timer does not \"fire after 0ms\". It fires when the stack is empty and the queue turns it into a task. By then the loop is long finished and var i is already 3. The same principle explains First Third Second: synchronous first, queued second.",
    quiz: [
      {
        q: "What prints first: console.log before or after setTimeout?",
        options: ["setTimeout callback first", "Synchronous console.log first", "They print together", "Random order"],
        answer: 1,
        why: "Synchronous code always runs before queued timer callbacks.",
        tests: "JavaScript runs one stack at a time",
      },
      {
        q: "Why do all three setTimeout callbacks in for(var i) print 3?",
        options: ["Each captures its own i", "var i is one shared binding, finished at 3", "setTimeout delays them differently", "The engine optimizes them away"],
        answer: 1,
        why: "var is function-scoped. All three closures read the same i, which is 3 when the loop ends.",
        tests: "var in a loop is one binding for every timer",
      },
      {
        q: "When does a setTimeout(..., 0) callback run?",
        options: ["Immediately", "After 0ms exactly", "After the stack empties", "Never"],
        answer: 2,
        why: "The callback is queued and runs when the call stack is empty, not at a precise time.",
        tests: "setTimeout queues work for when the stack is empty",
      },
      {
        q: "If a queued callback assigns summary = i (no var anywhere), where does summary land?",
        options: [
          "On the global object, assignments walk out of any function, queued or not",
          "Inside the timer's private scope",
          "Into the task queue",
          "Nowhere, queued code cannot assign",
        ],
        answer: 0,
        why: "Queued or not, the callback is a function and the assignment rule from lesson 1 applies: no var means the global object.",
        tests: "= without var creates a global",
      },
    ],
  },
  {
    id: 11,
    title: "Errors & try/catch: Thrown Values, Caught",
    goal: "See throw stop the line, catch receive the thrown value, finally always run, and custom errors as plain constructors.",
    tier: 0,
    sugarReplaces: "class-syntax custom errors",
    intro:
      "A function that cannot keep its promise to return a value has one loud option: throw. A throw stops the current line and unwinds the running call stack until a catch accepts the thrown value, the same call-stack rule lesson 10 taught, running backwards. This lesson builds the full path: throw, catch, finally, and custom error types as ordinary constructors linked to Error.prototype. Lesson 12's promise rejections reuse this exact vocabulary, so it lands here first.",
    sugarPreview: {
      text: "In everyday code you call a function, catch the specific error it throws, and report it. An error object's message property carries the detail text; the lesson below takes apart throw, catch and finally underneath.",
      code: `try {
  const parsedAge = parseAge(ageTextFromForm);
  console.log("age accepted: " + parsedAge);
} catch (errorCaught) {
  if (errorCaught instanceof ValidationError) {
    console.log("fix the form: " + errorCaught.message);
  } else {
    throw errorCaught;
  }
}`,
    },
    concepts: [
      {
        heading: "throw stops the line and unwinds the stack",
        text: "new Error with a message uses the built-in Error constructor to create an error object: its message is the detail text, its name is the string naming the type, so err.name reads that type name, and its stack, where the engine provides it, is text listing the call frames at creation. throw stops the current line, and the engine walks the call stack outward looking for a catch. Each function frame it passes is discarded, and its local bindings die with it. If no catch exists anywhere, the program itself fails. That is how a deep function hands a failure to an ancestor that knows what to do, without the callers in between passing it along.",
        purpose: "Watch one throw skip two callers and land in a catch far above.",
        code: `function deep() {
  throw new Error("engine trouble");
  console.log("never reached"); // the line is skipped
}
function middle() {
  deep();
  console.log("also never reached"); // the frame is discarded
}
function top() {
  try {
    middle();
  } catch (err) {
    console.log("caught: " + err.message);
  }
}
top(); // -> caught: engine trouble`,
      },
      {
        heading: "catch receives the thrown value and recovers",
        text: "The catch block runs only if something was thrown inside the try block, and its parameter is the thrown value: usually an Error object, but throw accepts any value. Catching is the recovery point. The stack has already unwound to here, and the program continues after the try/catch as if the call returned normally.",
        purpose: "Watch the catch recover, then the line after the try/catch run as normal.",
        code: `function parseAge(rawAge) {
  var parsedAge = Number(rawAge);
  if (parsedAge !== parsedAge) {
    throw new Error("not a number: " + rawAge);
  }
  return parsedAge;
}
function reportAgeParse(rawAge) {
  try {
    console.log("parsed " + parseAge(rawAge));
  } catch (err) {
    console.log("failed: " + err.message);
  }
  console.log("done with " + rawAge);
}
reportAgeParse("42"); // -> parsed 42, then done with 42
reportAgeParse("abc"); // -> failed: not a number: abc, then done with abc`,
        check: {
          q: "reportAgeParse(\"abc\"), which lines run?",
          options: ["The catch block, then the line after the try/catch","The catch block only, the function exits there","The line after the try/catch only","Nothing, the program stops"],
          answer: 0,
          why: "catch is a recovery point, not an exit: after it runs, execution continues after the try/catch exactly as if the call had returned.",
        },
      },
      {
        heading: "finally runs no matter which exit was taken",
        text: "finally runs on every exit path: normal completion, a caught error, an uncaught error passing through, even a return already in flight. That is why cleanup lives there, once, instead of once per path. finally does not swallow anything: a throw that entered finally continues outward after it finishes.",
        purpose: "Watch finally fire on success, on a caught error, and before a return lands.",
        code: `function attemptParse(rawInput) {
  try {
    var parsedValue = Number(rawInput);
    if (parsedValue !== parsedValue) {
      throw new Error("bad input");
    }
    return "ok: " + parsedValue; // return in flight
  } catch (err) {
    console.log("caught " + err.message);
  } finally {
    console.log("finally for " + rawInput);
  }
}
console.log(attemptParse("7")); // -> finally for 7, then ok: 7
console.log(attemptParse("x")); // -> caught bad input, finally for x, undefined`,
      },
      {
        heading: "Custom errors are constructors linked to Error.prototype",
        text: "A custom error is a plain constructor function whose prototype is an object linked to Error.prototype: the manual inheritance pattern from lesson 5, no class syntax. Set name so err.name reads correctly; message carries the detail. instanceof then recognizes the type through the prototype chain.",
        purpose: "Watch instanceof recognize the custom type through the prototype link.",
        code: `function ValidationError(message) {
  this.name = "ValidationError";
  this.message = message;
}
ValidationError.prototype = Object.create(Error.prototype);
ValidationError.prototype.constructor = ValidationError;
var err = new ValidationError("not a number: abc");
console.log(err instanceof ValidationError); // -> true
console.log(err instanceof Error); // -> true, through the link
console.log(err.name + ": " + err.message);
// -> ValidationError: not a number: abc`,
      },
      {
        heading: "instanceof in catch branches on the error type",
        text: "Because instanceof recognizes the type, a catch can branch: recover the error type it understands, and handle or rethrow the rest. RangeError is a built-in Error subtype for a value outside its allowed range, here a negative age. The branch is ordinary program logic on the caught value; the engine only delivered it here.",
        purpose: "Watch one catch recover ValidationError and report the other type differently.",
        code: `function ValidationError(message) {
  this.name = "ValidationError";
  this.message = message;
}
ValidationError.prototype = Object.create(Error.prototype);
ValidationError.prototype.constructor = ValidationError;
function parseAge(raw) {
  var value = Number(raw);
  if (value !== value) {
    throw new ValidationError("not a number: " + raw);
  }
  if (value < 0) { throw new RangeError("negative: " + value); }
  return value;
}
function readAge(raw) {
  try {
    console.log("parsed " + parseAge(raw));
  } catch (err) {
    if (err instanceof ValidationError) {
      console.log("bad input: " + err.message);
    } else {
      console.log(err.name + ": " + err.message);
    }
  }
}
readAge("42"); // -> parsed 42
readAge("abc"); // -> bad input: not a number: abc
readAge("-3"); // -> RangeError: negative: -3`,
        codeFocus: { start: 17, end: 24, label: "the branch on the caught type" },
        check: {
          q: "readAge(\"-3\") throws a RangeError. Which branch runs?",
          options: ["The else branch: RangeError is not a ValidationError, so instanceof is false","The ValidationError branch: every error matches the first instanceof","Neither: RangeError cannot be caught","Both branches, in order"],
          answer: 0,
          why: "instanceof checks the prototype chain for that exact type. A RangeError is an Error, but not a ValidationError, so the catch takes the else branch.",
        },
      },
      {
        heading: "The sugar you'll meet: class extends Error",
        text: "The class spelling maps onto the constructor above: extends Error links the prototype chain to Error.prototype, and super(message) runs the Error constructor work. The class name does not automatically become error.name, which is why both versions assign this.name explicitly. The manual version is a simplified model for name, message and instanceof, not a full Error replacement: it creates no stack text, which the real Error constructor records.",
        purpose: "Watch the manual constructor produce the same error the class above spells shorter.",
        codeSugar: `class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}
try {
  throw new ValidationError("not a number: abc");
} catch (err) {
  console.log(err instanceof Error); // -> true
  console.log(err.name + ": " + err.message);
}`,
        code: `function ValidationError(message) {
  this.message = message;
  this.name = "ValidationError";
}
ValidationError.prototype = Object.create(Error.prototype);
ValidationError.prototype.constructor = ValidationError;
try {
  throw new ValidationError("not a number: abc");
} catch (err) {
  console.log(err instanceof Error); // -> true
  console.log(err.name + ": " + err.message);
}`,
        sugarMap: [
          { sugar: "class ValidationError extends Error", real: "a constructor plus Object.create(Error.prototype) as its prototype" },
          { sugar: "super(message)", real: "storing this.message in the constructor body" },
        ],
        check: {
          q: "You meet class NotFoundError extends Error { constructor(id) { super(\"no \" + id); } }. What does extends do?",
          options: ["Links NotFoundError's prototype chain to Error.prototype, so instanceof Error works","Copies Error's properties into every instance","Makes the error uncatchable","Registers the error with try/catch"],
          answer: 0,
          why: "extends is the prototype link from this lesson, spelled once. super(message) is the parent constructor storing the message.",
        },
      },
    ],

    starter: `// Exercise: a safe divider that never crashes the program.
// divide(a, b) returns a / b, but b = 0 must not blow up the run.
// Write a DivideByZeroError constructor linked to Error.prototype and
// throw it from divide; safeDivide catches it and returns null,
// logging "DivideByZeroError: <message>" in that case.

function DivideByZeroError(message) {
  // your constructor here
}

function divide(a, b) {
  // throw DivideByZeroError when b is 0
}

function safeDivide(a, b) {
  // try/catch around divide; return null on the custom error
}

console.log(safeDivide(10, 2)); // -> 5
console.log(safeDivide(10, 0)); // -> null`,

    exercise:
      "Build DivideByZeroError as a constructor linked to Error.prototype, throw it from divide when b is 0, and catch it in safeDivide: log the error's name and message and return null, while a normal division returns the result.",

    notePrompt: "Trace one throw from deep code to its catch: which frames die, what does catch receive, and when does finally run?",

    noteTerms: ["throw", "unwind", "catch", "finally", "custom error", "instanceof branch"],

    exerciseTask: "Build DivideByZeroError linked to Error.prototype, throw it from divide when b is 0, and catch it in safeDivide.",

    exerciseConstraints: [

      "safeDivide logs the error name and message and returns null on the custom error.",

      "A normal division returns the result.",

    ],

    exerciseDoneWhen: [

      "safeDivide(10, 2) returns 5.",

      "safeDivide(10, 0) logs DivideByZeroError with its message and returns null.",

    ],

    solutions: [
      {
        title: "Custom error with a branching catch",
        note: "The constructor follows the manual inheritance pattern from lesson 5; instanceof recognizes the type through the prototype chain, and the catch recovers instead of crashing.",
        code: `function DivideByZeroError(message) {
  this.name = "DivideByZeroError";
  this.message = message;
}
DivideByZeroError.prototype = Object.create(Error.prototype);
DivideByZeroError.prototype.constructor = DivideByZeroError;

function divide(a, b) {
  if (b === 0) {
    throw new DivideByZeroError("cannot divide " + a + " by zero");
  }
  return a / b;
}

function safeDivide(a, b) {
  try {
    return divide(a, b);
  } catch (err) {
    if (err instanceof DivideByZeroError) {
      console.log(err.name + ": " + err.message);
      return null;
    }
    throw err; // unknown failure: let it keep unwinding
  }
}

console.log(safeDivide(10, 2));
console.log(safeDivide(10, 0));
// -> 5
// -> DivideByZeroError: cannot divide 10 by zero
// -> null`,
      },
    ],

    checklist: [
      "throw stops the line and unwinds the stack looking for a catch",
      "The catch parameter receives the thrown value",
      "finally runs on every exit path, success, caught error, return in flight",
      "Custom errors: constructor + prototype linked to Error.prototype",
      "instanceof in a catch branches on the error type",
    ],
    realTalk:
      "An uncaught throw is the loudest thing a program can do: the console turns red and the run dies. try/catch is not about hiding that, it is about deciding, at one exact frame of the stack, that this failure is expected and has a recovery. Everything below that frame is already gone; the discipline is choosing the frame that still knows what the program was doing.",
    quiz: [
      {
        q: "A throw happens two function calls deep. What happens to the caller in between?",
        options: [
          "Its frame is discarded, the throw unwinds until a catch accepts it",
          "It receives the error as a return value",
          "It re-throws automatically",
          "The program continues from the line after the throw",
        ],
        answer: 0,
        why: "throw unwinds the call stack frame by frame, discarding each one, until a catch accepts the thrown value, or the program dies.",
        tests: "throw stops the line and unwinds the stack",
      },
      {
        q: "After the catch block runs, where does execution continue?",
        options: [
          "After the try/catch, as if the call had returned",
          "Back inside the try block",
          "At the throw site",
          "The function exits immediately",
        ],
        answer: 0,
        why: "catch is a recovery point: once it runs, execution continues after the try/catch normally.",
        tests: "catch receives the thrown value and recovers",
      },
      {
        q: "Which exit paths run the finally block?",
        options: [
          "All of them, success, caught error, and a return in flight",
          "Only the error paths",
          "Only successful completion",
          "Only throws that no catch handled",
        ],
        answer: 0,
        why: "finally is the one block that runs on every exit path, which is why cleanup lives there.",
        tests: "finally runs no matter which exit was taken",
      },
      {
        q: "How does a catch branch on the error's type?",
        options: [
          "err instanceof ValidationError, the prototype chain answers",
          "err.type === \"ValidationError\"",
          "err.name is the only way",
          "throw stores the type in a hidden field",
        ],
        answer: 0,
        why: "A custom error's prototype is linked to Error.prototype, so instanceof recognizes the type through the chain, the same walk instanceof always does.",
        tests: "Custom errors are constructors linked to Error.prototype",
      },
    ],
  },
  {
    id: 12,
    title: "Promises & then: the reaction machine",
    goal: "Build the promise machinery by hand: callbacks, states, reactions, microtask order.",
    tier: 0,
    sugarReplaces: "async/await, implicit promise wrapping",
    intro:
      "Asynchronous code is a function you hand to code that runs later. A promise makes that hand-off composable: an object holding a state and a list of waiting functions, the state calls them reactions, built once by the function you hand to new Promise, the executor, which runs immediately. then chains those reactions. The next lesson names the spelling modern code uses for exactly this machine.",
    sugarPreview: {
      text: "In everyday code fetch(url) starts a request and returns a promise for the response; response.json() reads the response body as JSON text and returns a promise for the parsed data, with JSON itself lesson 16's text format. then chains the next step onto that promise and catch handles a rejection. The lesson below takes apart the promise state machine and reactions underneath.",
      code: `fetch("/api/user")
  .then((response) => response.json())
  .then((loadedUser) => {
    console.log("loaded " + loadedUser.name);
  })
  .catch((errorCaught) => {
    console.log("load failed: " + errorCaught.message);
  });`,
    },
    concepts: [
      {
        heading: "A callback is the function you hand to later code",
        text: "Before promises, async meant a callback argument: the function runs later, when the operation finishes. The convention is (err, value): err carries the failure, value carries the result, and the callback checks err first.",
        purpose: "Watch the callback fire after the sync code, carrying err and the fetched name.",
        code: `function fetchName(callback) {
  setTimeout(function () {
    callback(null, "ada");
  }, 20);
}
console.log("before");
fetchName(function (err, fetchedName) {
  if (err) { console.log("failed"); return; }
  console.log("got " + fetchedName);
});
console.log("after");
// -> before, after, got ada`,
      },
      {
        heading: "A promise is an object with a state machine inside",
        text: "A promise is a three-state machine: pending, fulfilled, rejected. The executor is the function you hand to new Promise; new Promise(executor) runs it immediately, with resolve and reject as its two functions. The mapping is fixed: resolve(value) with a plain value moves it to fulfilled with that value; reject(reason) moves it to rejected with that reason. Settled means no longer pending, either fulfilled or rejected, and to settle is to make that one final move out of pending; the first of resolve or reject to run wins. then registers a reaction, which never runs synchronously, even on a settled promise. fetch(url) returns such a promise.",
        purpose: "Watch the executor run right away, then the reaction run after the sync code.",
        code: `var readyPromise = new Promise(function (resolve, reject) {
  console.log("executor runs now"); // synchronous, not later
  resolve("ready");
});
console.log("after construction");
readyPromise.then(function (value) {
  console.log("resolved with " + value);
});
// -> executor runs now, after construction, resolved with ready`,
        check: {
          q: "When does the promise executor run?",
          options: ["Immediately, during new Promise","When then is first called","When resolve is defined","After the microtask queue drains"],
          answer: 0,
          why: "The executor is called synchronously by the constructor; the logging order proves it. Only the reactions (then callbacks) wait.",
        },
      },
      {
        heading: "Promise reactions are queued as microtask jobs",
        text: "A promise does not run its reactions the moment it settles, leaves pending for fulfilled or rejected, and they do not wait behind timer callbacks either: each reaction is queued as a microtask job. When the current code finishes and the stack empties, the microtask queue runs before any timer callback. That is why a reaction always logs before setTimeout with a zero delay.",
        purpose: "Watch the reaction run after the sync code but ahead of the 0ms timer.",
        code: `console.log("sync");
var alreadyResolvedPromise = new Promise(function (resolve) {
  resolve("microtask");
});
alreadyResolvedPromise.then(function (resolvedValue) {
  console.log(resolvedValue);
});
setTimeout(function () { console.log("timer"); }, 0);
// -> sync, microtask, timer`,
      },
      {
        heading: "then returns a new promise",
        text: "then registers a reaction and returns a new promise, never the same one. The returned promise settles when the callback finishes, with the returned value, or with a returned promise's outcome. That hand-off is the entire chaining mechanism. The code starts from Promise.resolve(\"done\"), a built-in shortcut stored on the Promise constructor: Promise.resolve(value) returns a promise that, for a plain value like \"done\", is already fulfilled with value, the same end state as new Promise(function (resolve) { resolve(value); }) without writing the executor. Its reactions still wait as microtasks; already fulfilled does not mean synchronous.",
        purpose: "Watch Promise.resolve hand over an already fulfilled promise, then two different promises pass one value down a chain.",
        code: `var originalPromise = Promise.resolve("done");
var chainedPromise = originalPromise.then(function (value) {
  return value + "!";
});
console.log(originalPromise === chainedPromise); // -> false
chainedPromise.then(function (value) {
  console.log(value); // -> done!
});`,
      },
      {
        heading: "catch is then with only a failure handler",
        text: "promise.catch(fn) is exactly promise.then(null, fn): a rejection reaction with no success reaction. Either spelling returns a new promise, so a chain can end with catch and still be built on then.",
        purpose: "Watch a rejected promise land in catch, spelled both ways.",
        code: `var rejectedPromise = new Promise(function (resolve, reject) {
  reject("boom");
});
rejectedPromise.then(null, function (reason) {
  console.log("then caught: " + reason);
});
rejectedPromise.catch(function (reason) {
  console.log("catch caught: " + reason);
});
// -> then caught: boom, catch caught: boom`,
      },
      {
        heading: "Returning a promise from then makes the chain wait",
        text: "If a then callback returns a promise, the chain's next step waits for that promise to settle before running. This is how sequential async steps are built without async/await: each return hands the waiting job to the next then.",
        purpose: "Watch two delays run in order, one per then.",
        code: `function delay(ms, valueToResolve) {
  return new Promise(function (resolve) {
    setTimeout(function () { resolve(valueToResolve); }, ms);
  });
}
delay(20, "first").then(function (finishedLabel) {
  console.log(finishedLabel + " finished");
  return delay(10, "second");
}).then(function (finishedLabel) {
  console.log(finishedLabel + " finished");
});
// -> first finished, second finished`,
        check: {
          q: "What makes the second then wait for the second delay?",
          options: ["The first callback returned delay's promise, so the chain settles with it","then adds a fixed 10ms wait","The second then polls the first promise","Delays always run in declaration order"],
          answer: 0,
          why: "A then callback that returns a promise hands that promise's outcome to the next then. The chain waits: that is the whole mechanism await was built on.",
        },
      },
      {
        heading: "Build the promise engine by hand: state and settled value",
        text: "Now assemble the machine this lesson used, one store at a time. First store: state remembers whether the result arrived, and settledValue remembers the result itself, so a then that arrives after settling can still read it. settle is one-way: the first resolve or reject call locks the outcome, later calls return without changing anything. queueMicrotask(callback) queues callback as a microtask job, the same queue Concept 3 used, so this step's late then still never runs synchronously. Reactions that arrive early are the next concept.",
        purpose: "Watch a late then read the stored value, while the second resolve is ignored.",
        code: `function ManualPromise(executor) {
  var state = "pending";
  var settledValue = null;
  function settle(nextState, valueToStore) {
    if (state !== "pending") { return; } // first settle wins
    state = nextState;
    settledValue = valueToStore;
  }
  this.then = function (onFulfilled) {
    queueMicrotask(function () { onFulfilled(settledValue); });
  };
  executor(
    function (value) { settle("fulfilled", value); },
    function (reason) { settle("rejected", reason); }
  );
}
var manualPromise = new ManualPromise(function (resolve) {
  resolve("manual");
  resolve("ignored"); // state is no longer pending
});
manualPromise.then(function (value) { console.log(value); });
console.log("sync");
// -> sync, manual`,
        codeFocus: { start: 2, end: 8, label: "the two stores and the one-way settle" },
      },
      {
        heading: "Build the promise engine by hand: reactions wait in a list",
        text: "Second store: reactions remembers callbacks that arrived before the result. Both stores are needed because producer and consumer can arrive in either order: an early then waits in the list, a late then reads settledValue. When settle runs, it queues each waiting reaction with queueMicrotask, so reactions run as microtask jobs, never synchronously inside resolve.",
        purpose: "Watch an early then wait in the list until settle queues it as a microtask.",
        code: `function ManualPromise(executor) {
  var state = "pending";
  var settledValue = null;
  var reactions = [];
  function queueReaction(reaction) {
    queueMicrotask(function () { reaction(settledValue); });
  }
  function settle(nextState, valueToStore) {
    if (state !== "pending") { return; }
    state = nextState;
    settledValue = valueToStore;
    for (var i = 0; i < reactions.length; i = i + 1) {
      queueReaction(reactions[i]);
    }
  }
  this.then = function (onFulfilled) {
    if (state === "pending") {
      reactions[reactions.length] = onFulfilled; // wait in the list
    } else {
      queueReaction(onFulfilled); // late then: queue it now
    }
  };
  executor(
    function (value) { settle("fulfilled", value); },
    function (reason) { settle("rejected", reason); }
  );
}
var manualPromise = new ManualPromise(function (resolve) {
  setTimeout(function () { resolve("later"); }, 10);
});
manualPromise.then(function (value) { console.log(value); });
console.log("sync");
// -> sync, later`,
        codeFocus: { start: 4, end: 22, label: "the reactions list and the early/late then split" },
        check: {
          q: "Why does ManualPromise need both settledValue and reactions?",
          options: ["The result and the callback can arrive in either order, so each side needs somewhere to wait","settledValue is a backup copy of reactions","reactions stores resolved values","queueMicrotask requires two arrays"],
          answer: 0,
          why: "If the callback arrives first, reactions stores it until settle. If the result arrives first, settledValue stores it until then. State records which side is still waiting.",
        },
      },
      {
        heading: "Build the promise engine by hand: reject picks the other handler",
        text: "Last piece: each reaction carries two handlers, and the settled state picks which one queueReaction calls. That is the whole engine. This simplified version deliberately leaves out then chaining (then returning a new promise), executor-throw rejection (a throw inside the executor rejecting it), thenable adoption (following an object with a then method), non-function handler pass-through (a missing handler forwarding the outcome) and unhandled-rejection reporting (warning when a rejection has no catch), which the real Promise adds on top.",
        purpose: "Watch a rejection skip the success handler and land in the failure handler.",
        code: `function ManualPromise(executor) {
  var state = "pending";
  var settledValue = null;
  var reactions = [];
  function queueReaction(reaction) {
    queueMicrotask(function () {
      if (state === "fulfilled") {
        reaction.onFulfilled(settledValue);
      } else if (typeof reaction.onRejected === "function") {
        reaction.onRejected(settledValue);
      }
    });
  }
  function settle(nextState, valueToStore) {
    if (state !== "pending") { return; }
    state = nextState;
    settledValue = valueToStore;
    for (var i = 0; i < reactions.length; i = i + 1) {
      queueReaction(reactions[i]);
    }
  }
  this.then = function (onFulfilled, onRejected) {
    var reaction = { onFulfilled: onFulfilled, onRejected: onRejected };
    if (state === "pending") {
      reactions[reactions.length] = reaction;
    } else {
      queueReaction(reaction);
    }
  };
  executor(
    function (value) { settle("fulfilled", value); },
    function (reason) { settle("rejected", reason); }
  );
}
var manualPromise = new ManualPromise(function (resolve, reject) {
  reject("boom");
});
manualPromise.then(
  function (value) { console.log("fulfilled: " + value); },
  function (reason) { console.log("rejected: " + reason); }
);
console.log("sync");
// -> sync, rejected: boom`,
        codeFocus: { start: 5, end: 13, label: "the state picks which handler runs" },
        check: {
          q: "The executor rejects before then is called. What does the late then do?",
          options: ["It queues the reaction, and queueReaction calls onRejected with the stored reason","It throws, because the promise already settled","It calls onFulfilled with the reason","Nothing: a settled promise ignores then"],
          answer: 0,
          why: "settledValue kept the reason and state kept \"rejected\", so a late then queues its reaction and the state picks the failure handler.",
        },
      },
      {
        heading: "The sugar you'll meet: async and await",
        text: "Lesson 13 teaches this spelling in full; recognize it now: async marks a function that returns a promise, and await p pauses that function until p settles, then continues with the value. The rest of the function is the then reaction, so each await line is one then in this lesson's chain.",
        purpose: "Watch the then chain do the same waiting the await above spells shorter.",
        codeSugar: `function delay(ms, valueToResolve) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(valueToResolve), ms);
  });
}
async function runSequentialDelays() {
  const firstResult = await delay(20, "first");
  console.log(firstResult + " finished");
  const secondResult = await delay(10, "second");
  console.log(secondResult + " finished");
}
runSequentialDelays();
// -> first finished, second finished`,
        code: `function delay(ms, valueToResolve) {
  return new Promise(function (resolve) {
    setTimeout(function () { resolve(valueToResolve); }, ms);
  });
}
delay(20, "first").then(function (firstResult) {
  console.log(firstResult + " finished");
  return delay(10, "second");
}).then(function (secondResult) {
  console.log(secondResult + " finished");
});
// -> first finished, second finished`,
        sugarMap: [
          { sugar: "const firstResult = await delay(20, \"first\")", real: "delay(20, \"first\").then(function (firstResult) { ... })" },
          { sugar: "return inside async", real: "resolving the promise the async call returned" },
        ],
        check: {
          q: "You meet const user = await fetchUser(); inside an async function. What is the then version?",
          options: ["fetchUser().then(function (user) { /* the rest of the function */ })","fetchUser(user)","await runs fetchUser synchronously","user is a promise"],
          answer: 0,
          why: "await registers the remainder of the async function as the reaction. The value arrives as the reaction's argument, exactly like a then callback parameter.",
        },
      },
    ],

    starter: `// Exercise: promisify a callback-style function.
// read(name, callback) calls callback(err, value).

function promisify(fn) {
  return function () {
    // your code here: return a new Promise
  };
}

function read(name, callback) {
  setTimeout(function () {
    if (name === "missing") {
      callback(new Error("not found"));
      return;
    }
    callback(null, name + "=on");
  }, 40);
}

var readPromise = promisify(read);
readPromise("theme").then(function (value) {
  console.log(value);
});`,

    exercise:
      "Build promisify: it takes an (arg, callback) function and returns a function that returns a Promise. Then chain two Promises with then and catch, returning the second promise from the first reaction so the chain waits.",

    notePrompt: "Name the three promise states, the two stores the hand-built engine needs, and why reactions run as microtasks.",

    noteTerms: ["pending / fulfilled / rejected", "executor", "reaction", "microtask queue", "settledValue", "reactions list"],

    exerciseTask: "Build promisify: it takes an (arg, callback) function and returns a function that returns a Promise, then chain two promises with then and catch.",

    exerciseConstraints: [

      "Return the second promise from the first reaction so the chain waits.",

      "Rejection from the callback err reaches catch.",

    ],

    exerciseDoneWhen: [

      "The promisified call resolves with the callback value.",

      "A callback error lands in catch, and the chain waits for the returned promise.",

    ],
    solutions: [
      {
        title: "promisify",
        note: "The callback appended to the argument list is the bridge between the callback world and the promise world.",
        code: `function promisify(fn) {
  return function () {
    var args = [];
    for (var i = 0; i < arguments.length; i = i + 1) {
      args[args.length] = arguments[i];
    }
    return new Promise(function (resolve, reject) {
      args[args.length] = function (err, value) {
        if (err) { reject(err); return; }
        resolve(value);
      };
      fn.apply(null, args);
    });
  };
}

function read(name, callback) {
  setTimeout(function () {
    if (name === "missing") { callback(new Error("not found")); return; }
    callback(null, name + "=on");
  }, 40);
}

var readPromise = promisify(read);
readPromise("theme").then(function (value) {
  console.log(value); // -> theme=on
  return readPromise("missing");
}).then(function (value) {
  console.log(value);
}).catch(function (err) {
  console.log("caught: " + err.message); // -> caught: not found
});`,

      },
      {
        title: "Chain two promises",
        note: "Returning a promise from then makes the next then wait for it. That is the whole mechanism await was built on.",
        code: `function delay(ms) {
  return new Promise(function (resolve) {
    setTimeout(function () { resolve(ms); }, ms);
  });
}

delay(30).then(function (ms) {
  console.log("first " + ms); // -> first 30
  return delay(20);
}).then(function (ms) {
  console.log("second " + ms); // -> second 20
  return "done";
}).then(function (value) {
  console.log(value); // -> done
});`,

      },
    ],
    checklist: [
      "Start with a callback signature (err, value)",
      "Construct promises with new Promise(executor)",
      "Return a value from then to keep the chain alive",
      "Use catch instead of a second then handler",
      "Promise reactions are queued as microtask jobs and run before timer callbacks",
      "Build the engine in stages: state and settledValue, then the reactions list, then the reject handler",
    ],
    realTalk:
      "A promise is not magic and it is not a thread. It is an object with a state (pending, fulfilled, rejected) and a list of reactions that run as microtasks, queued jobs the engine runs right after your current code finishes. The async/await spelling of this exact machine is the next lesson's subject.",
    quiz: [
      {
        q: "What does then return?",
        options: ["The resolved value", "A new promise", "The original promise", "undefined"],
        answer: 1,
        why: "then always returns a new promise, which is what allows chaining.",
        tests: "then returns a new promise",
      },
      {
        q: "What is catch(fn) equivalent to?",
        options: ["then(fn, fn)", "then(null, fn)", "new Promise(fn)", "then(fn, null)"],
        answer: 1,
        why: "catch is a convenience wrapper around a rejected handler in then.",
        tests: "catch is then with only a failure handler",
      },
      {
        q: "promise.then(function () { return delay(50); }).then(function () { console.log(\"next\"); });, when does \"next\" log?",
        options: [
          "After the delay's promise settles",
          "Immediately, then never waits for a return value",
          "Before the delay starts",
          "Only if the delay rejects",
        ],
        answer: 0,
        why: "Returning a promise from a then callback hands the waiting job to the next then: the chain waits for that promise to settle before the next step runs.",
        tests: "Returning a promise from then makes the chain wait",
      },
      {
        q: "Sync code queues a promise reaction and a setTimeout callback. Which runs first?",
        options: [
          "The promise reaction, reactions wait closer to the stack than timer tasks",
          "The timer, setTimeout has priority",
          "Whichever was queued first",
          "They run together",
        ],
        answer: 0,
        why: "Both wait for the stack to empty, but promise reactions are queued as microtask jobs and run before timer tasks. The stack-first rule stands; the queue has layers.",
        tests: "Promise reactions are queued as microtask jobs",
      },
    ],
  },
  {
    id: 13,
    title: "Async & Await: the Spelling of the Chain",
    goal: "Read and write the modern spelling of the promise machine: async wraps returns, await registers the rest as a reaction.",
    tier: 0,
    sugarReplaces: "implicit promise wrapping, .then chains for sequential steps",
    intro:
      "Lesson 12 built the machine: a promise holds a state, reactions queue as microtasks, and a returned promise hands the waiting job to the next then. This lesson names the spelling modern code uses for that machine. async before function wraps whatever the function returns into a promise. await suspends one function, the rest of it queues as a reaction, while the page keeps running. Neither adds a thread, a new queue, or magic: the same rules lesson 12 built, written top to bottom.",
    sugarPreview: {
      text: "In everyday code async and await sequence dependent steps and return a promise for the final value, and the lesson below takes apart how that spelling translates to then chains.",
      code: `async function loadProfileSummary(userIdToLoad) {
  const loadedUser = await loadUser(userIdToLoad);
  const loadedRole = await loadRole(loadedUser.id);
  return loadedUser.name + " (" + loadedRole + ")";
}

loadProfileSummary(42).then((profileSummary) => {
  console.log(profileSummary);
});`,
    },
    concepts: [
      {
        heading: "async marks a function whose return value is a promise",
        text: "Writing async before function changes one thing: whatever the function returns comes back wrapped in a promise, return \"value\" resolves with \"value\", throw rejects. Inside, the body runs synchronously exactly as written; async alone adds no waiting and no pausing. The caller reacts with then exactly as with any promise built by hand.",
        purpose: "Watch an async function's return arrive through then, like a hand-built promise.",
        code: `async function load() {
  return "value";
}

var loadPromise = load();
console.log(loadPromise instanceof Promise); // -> true, the return was wrapped
loadPromise.then(function (valueLoaded) {
  console.log("got: " + valueLoaded);
});
// -> true, the return was wrapped
// -> got: value`,
      },
      {
        heading: "await pauses one async function, not the page",
        text: "await p can only appear inside an async function. When it runs, the rest of that function is stored as a reaction on p, the same microtask queue a then callback uses (lesson 12), and the function returns a pending promise to its caller. The page keeps running; when p settles, the queued rest resumes with the settled value. await is then with a pause that reads top to bottom: sequential steps look like plain lines again.",
        purpose: "Watch await order two delays top to bottom while the page never blocks.",
        code: `function delay(ms, label) {
  return new Promise(function (resolve) {
    setTimeout(function () { resolve(label); }, ms);
  });
}

async function run() {
  console.log("start");
  var first = await delay(20, "first");
  console.log(first + " done");
  var second = await delay(10, "second");
  console.log(second + " done");
  return "all settled";
}

run().then(function (summary) {
  console.log(summary);
});
console.log("sync end");
// -> start
// -> sync end
// -> first done
// -> second done
// -> all settled`,
        check: {
          q: "While await waits for its promise, what can the page do?",
          options: [
            "Nothing, the whole page is paused until the promise settles",
            "Everything else, only this one async function is suspended",
            "Only code inside other async functions",
            "It depends on the promise's delay",
          ],
          answer: 1,
          why: "await suspends only the async function it appears in: the rest of the function is queued as a reaction on the promise, and the page keeps running until the microtask queue delivers.",
        },
      },
      {
        heading: "The two spellings translate line by line",
        text: "A then chain and an async function with awaits are the same computation: each await is one then, each returned value flows to the next await, and a returned promise makes the translation wait, the chain-wait rule from lesson 12, unchanged. Read old code by converting each .then(function (value) { ... }) step into a var value = await ... line, and new code is read the same way backwards.",
        purpose: "Watch the same delays run through both spellings with identical output.",
        code: `function delay(ms, label) {
  return new Promise(function (resolve) {
    setTimeout(function () { resolve(label); }, ms);
  });
}

// the then spelling (lesson 12)
delay(20, "first").then(function (value) {
  console.log(value + " via then");
  return delay(10, "second");
}).then(function (value) {
  console.log(value + " via then");
});

// the await spelling: same steps, one reading order
async function run() {
  var first = await delay(20, "first");
  console.log(first + " via await");
  var second = await delay(10, "second");
  console.log(second + " via await");
}
run();
// -> first via then
// -> first via await
// -> second via then
// -> second via await, both spellings ran at the same time`,
      },
      {
        heading: "Rejection becomes thrown: try/catch awaits it",
        text: "In a then chain the rejection reaction was the second argument or catch. Inside an async function, a rejected promise under await resurfaces as a throw at that line, so the ordinary try/catch from lesson 11 catches it, one error path for sync and async code alike. The async function's own promise rejects in that case, and its caller reacts with then or their own try/catch.",
        purpose: "Watch a rejection under await land in the catch of a plain try.",
        code: `var rejectedPromise = new Promise(function (resolve, reject) {
  reject("boom");
});

async function run() {
  try {
    await rejectedPromise;
    console.log("never reached");
  } catch (err) {
    console.log("caught: " + err);
  }
  return "survived";
}

run().then(function (summary) {
  console.log(summary);
});
// -> caught: boom
// -> survived`,
      },
    ],
    checklist: [
      "async before function: the return value becomes a promise",
      "await only inside async functions",
      "await registers the rest as a reaction, settlement queues it as a microtask",
      "The page keeps running while one function is suspended",
      "A rejected await is a throw, catch it with plain try/catch",
    ],
    exercise:
      "Rewrite the three-step delay chain as one async function with two awaits, keeping the same console.log lines in the same order. Then make the middle step return a rejected promise and wrap the awaits in try/catch to prove the rejection lands in the catch block.",
    notePrompt: "Translate one await line into its then version: what is registered, what value arrives, and where does a rejection land?",
    noteTerms: ["async function", "await", "reaction", "rejection as throw", "try/catch"],
    exerciseTask: "Rewrite the three-step delay chain as one async function with two awaits, keeping the same log lines in the same order.",
    exerciseConstraints: [
      "Then make the middle step return a rejected promise.",
      "Wrap the awaits in try/catch so the rejection lands in the catch block.",
    ],
    exerciseDoneWhen: [
      "The async version logs in the same order as the chain.",
      "The rejected middle step is caught and reported, not unhandled.",
    ],
    realTalk:
      "Log an async function's return and open its [[Prototype]], the internal prototype link label from lesson 5: it is a promise, the same object new Promise built in lesson 12. await is not sleep and not a thread, it is then written in the middle of the function, with the engine moving the remaining lines into the reaction queue for you. Strip the keywords and the machine from lesson 12 is still the whole story.",
    quiz: [
      {
        q: "What does calling an async function return?",
        options: ["The function's return value directly", "A promise settled with that value", "undefined, async functions return nothing", "A generator"],
        answer: 1,
        why: "async wraps whatever the function returns into a promise: the caller reacts with then exactly as with any hand-built promise.",
        tests: "async marks a function whose return value is a promise",
      },
      {
        q: "While an async function sits at await p, what can the rest of the page do?",
        options: ["Nothing", "Anything, only this function is suspended", "Only run other async functions", "Only run microtasks"],
        answer: 1,
        why: "await registers the rest of that one function as a reaction on p. When p settles, that continuation is queued as a microtask and later runs on the call stack.",
        tests: "await pauses one async function, not the page",
      },
      {
        q: "p.then(function (v) { return step2(v); }).then(step3) written with await is:",
        options: [
          "var v = await p; var s2 = await step2(v); await step3(s2);, each then is one await",
          "await p; await step2; await step3, values carry over automatically",
          "await p.then(step2).then(step3), await replaces every then",
          "await cannot express a then chain",
        ],
        answer: 0,
        why: "The two spellings translate line by line: one then becomes one await, and each returned value is bound with var before the next await uses it.",
        tests: "The two spellings translate line by line",
      },
      {
        q: "await rejectedPromise (a rejected promise) inside try/catch does what?",
        options: [
          "Throws at that line, so the catch block runs",
          "Silently ignores the rejection",
          "Skips the catch and returns undefined",
          "Retries the promise",
        ],
        answer: 0,
        why: "A rejected promise under await resurfaces as a throw at that line, the same try/catch from lesson 11 catches sync and async failures alike.",
        tests: "Rejection becomes thrown: try/catch awaits it",
      },
    ],
    starter: `// Exercise: read a then chain, write it with async/await.
// This chain runs three steps in order. Rewrite it as one async function
// using await, with the same console.log lines in the same order.

function delay(ms, label) {
  return new Promise(function (resolve) {
    setTimeout(function () { resolve(label); }, ms);
  });
}

delay(20, "one")
  .then(function (value) {
    console.log(value + " done");
    return delay(10, "two");
  })
  .then(function (value) {
    console.log(value + " done");
    return "chain finished";
  })
  .then(function (message) {
    console.log(message);
  });`,
    solutions: [
      {
        title: "The chain rewritten as one async function",
        note: "Each then step becomes one await line; the final then's argument becomes the async function's return value, observed through then by the caller.",
        code: `function delay(ms, label) {
  return new Promise(function (resolve) {
    setTimeout(function () { resolve(label); }, ms);
  });
}

async function run() {
  var one = await delay(20, "one");
  console.log(one + " done");
  var two = await delay(10, "two");
  console.log(two + " done");
  return "chain finished";
}

run().then(function (message) {
  console.log(message);
});
// -> one done
// -> two done
// -> chain finished`,
      },
    ],
  },
  {
    id: 14,
    title: "Generators & Iterators: Manual State Machines",
    goal: "Write an iterator by hand, then read function* and yield as the same machine with the state bookkeeping done for you.",
    tier: 0,
    sugarReplaces: "function*, yield, for...of",
    intro:
      "Two separate protocols run everything called iteration. An iterator is an object with a next method returning { value, done }; an iterable is an object with a Symbol.iterator method that returns an iterator. A generator is a named kind of iterator: the one a function* call produces, its body waiting between yields. Writing the machine by hand shows there is nothing hidden: a closure remembers the position, and Symbol.iterator is the door loop syntax knocks on to get that machine.",
    sugarPreview: {
      text: "In everyday code a generator function yields values one at a time and for...of consumes them, and the lesson below takes apart the iterator protocol underneath.",
      code: `function* idSequence() {
  yield 101;
  yield 102;
  yield 103;
}
for (const nextId of idSequence()) console.log(nextId);
// -> 101
// -> 102
// -> 103`,
    },
    concepts: [
      {
        heading: "An iterator is an object with a next method",
        text: "The whole protocol is one method: next() returns { value, done }. value is the current item; done signals the end. Any object with such a next is an iterator, no special class required.",
        purpose: "Watch a hand-written next deliver 0, then 1, then done.",
        code: `var it = {
  index: 0,
  next: function () {
    if (this.index < 2) {
      this.index = this.index + 1;
      return { value: this.index - 1, done: false };
    }
    return { value: undefined, done: true };
  }
};
console.log(it.next()); // -> { value: 0, done: false }
console.log(it.next()); // -> { value: 1, done: false }
console.log(it.next()); // -> { value: undefined, done: true }`,
      },
      {
        heading: "State lives in a closure between calls",
        text: "A factory is a function whose job is to make and return a new object. Between next() calls the iterator must remember where it was. The hand-written way is a closure: the factory makeIterator creates the state variables, and next reads and writes them. Each factory call produces an independent machine.",
        purpose: "Watch two iterators keep separate positions.",
        code: `function makeIterator() {
  var position = 0;
  return {
    next: function () {
      position = position + 1;
      return { value: position, done: false };
    }
  };
}
var a = makeIterator();
var b = makeIterator();
a.next();
a.next();
console.log(a.next().value); // -> 3, a's own position
console.log(b.next().value); // -> 1, b never touched`,
        diagram: "iterator-state",
        diagramTitle: "Two iterators, two captured positions",
        diagramCaption: "Each makeIterator() call captures its own position binding. Calling a.next() three times moves only a's position; b still starts at 1.",
        diagramLabels: ["a: position = 3", "b: position = 1", "next() reads and writes the captured position"],
        check: {
          q: "What remembers an iterator's position between .next() calls?",
          options: ["The closure: next reads and writes the factory's variables","The engine suspends the function","A cursor stored on the object's prototype","Nothing, each call restarts"],
          answer: 0,
          why: "position lives in makeIterator's scope; every next() call updates it. A generator's suspended frame replaces the closure, but the remembering job is identical.",
        },
      },
      {
        heading: "function* is a factory for iterators",
        text: "Yes, plainly: a function* is the function that creates the iterator, exactly like makeIterator returned its object. Calling demo() does not run the body; it builds the machine and returns it. That returned object has a name of its own: a generator. The declaration is the generator function, the object it returns is the generator, and the object is the one you hold and call .next() on.",
        purpose: "Watch calling the generator function produce no output at all.",
        code: `function* demo() {
  console.log("body");
  yield 1;
}
var it = demo(); // nothing printed: the body has not run yet
console.log("start");
console.log(typeof it.next); // -> function, the product is the iterator
it.next(); // -> body, the first next() starts the body`,
      },
      {
        heading: "next() runs the body to the next yield, then suspends",
        text: "The body runs one piece at a time: each .next() runs to the next yield, hands that value out, and suspends with the locals parked where they were. yield is both the pause and the return slot: the value after it becomes the value in { value, done }. The engine writes the resume bookkeeping the hand-written closure did, so the sugar replaces exactly that.",
        purpose: "Watch each .next() run one piece of the body and park at the next yield.",
        code: `function* numbers() {
  console.log("body started");
  yield 0;
  console.log("resumed");
  yield 1;
}
var it = numbers();
console.log(it.next().value); // -> body started, then 0
console.log(it.next().value); // -> resumed, then 1
console.log(it.next().done); // -> true, the body finished`,
      },
      {
        heading: "The returned generator object is the iterator",
        text: "Keep the factory and the product separate: demo is the generator function, demo() is the call, and the returned generator object is the iterator. The factory has no next method; the product does. That next is not stored on each generator object: it is found through the prototype chain, the shared-method mechanism from lesson 5. Every generator object is an iterator, but not every iterator is a generator object: the hand-written objects above qualify without any function* behind them.",
        purpose: "Watch next exist on the returned object, not on the factory, and not as an own property.",
        code: `function* demo() {
  yield 1;
}
var it = demo();
console.log(typeof demo.next); // -> undefined, factory, not iterator
console.log(typeof it.next); // -> function, product is the iterator
console.log(it.hasOwnProperty("next")); // -> false, on the prototype
console.log(Object.keys(it).length); // -> 0, no own properties
console.log(it.next().value); // -> 1`,
        check: {
          q: "it.hasOwnProperty(\"next\") is false, yet it.next() works. Why?",
          options: ["next is found through the prototype chain","next is created by the first call","hasOwnProperty does not work on generators","Object.keys deleted it"],
          answer: 0,
          why: "Generator objects share next through their prototype chain. It is callable on the object without being an own property of that object.",
        },
      },
      {
        heading: "yield hands a value out and parks the body",
        text: "First direction: yield x pauses the body and x becomes the value in { value, done: false } that next() returns. A return x is different: it ends the body and supplies the final { value: x, done: true }. return does not hand x out as a normal item; it only fills the last result.",
        purpose: "Watch yield wrap as done: false and return wrap as done: true.",
        code: `function* echo() {
  yield "first";
  yield "second";
  return "final";
}
var gen = echo();
console.log(gen.next()); // -> { value: "first", done: false }
console.log(gen.next()); // -> { value: "second", done: false }
console.log(gen.next()); // -> { value: "final", done: true }`,
        check: {
          q: "A generator body ends with return 99. What does the last next() return?",
          options: ["{ value: 99, done: true }","{ value: 99, done: false }","{ value: undefined, done: true }, return values are dropped","99, unwrapped"],
          answer: 0,
          why: "yield x wraps as { value: x, done: false }; return x wraps as { value: x, done: true }. The return value fills the final result, it is not yielded as an item.",
        },
      },
      {
        heading: "yield is a two-way slot: hands a value out, takes one in",
        text: "Second direction, the surprise: when the next .next() call resumes the body, that same yield evaluates to the argument the call carried. .next() with no argument resumes with undefined; .next(99) resumes with 99. Nothing writes into a variable directly: yield is an expression, so in var got = yield \"first\" the assignment has not happened while the body is parked. The resuming next(99) first makes the yield expression's result 99, and only then does the ordinary assignment set got = 99. The first next() argument has nowhere to land, no yield is parked yet, so it is ignored. That input side is why next may carry an argument at all: the caller can answer whatever the yield handed out.",
        purpose: "Watch one .next(99) resume the parked body with 99 as the yield's value.",
        code: `function* echo() {
  var got = yield "first"; // hands "first" out; assignment waits
  console.log("received: " + got);
  yield "second";
}
var gen = echo();
console.log(gen.next().value); // -> first, body parked at the yield
console.log(gen.next(99).value); // -> received: 99, then second
console.log(gen.next().done); // -> true`,
        check: {
          q: "var got = yield \"first\"; then gen.next(99) is called. What is got?",
          options: ["99, the yield evaluates to the argument the resuming call carried","\"first\", the yield evaluates to what it handed out","undefined, yields never receive values","A promise of 99"],
          answer: 0,
          why: "A yield hands its value out, then evaluates to the argument of the .next() call that resumes the body. With no argument that value is undefined.",
        },
      },
      {
        heading: "Hand-written: next(arg) feeds the parked line",
        text: "The same machine without yield: a state variable remembers where the body is parked, and next(arg) feeds arg back to that parked line. The arg of the second next() call, the resume, is what lands in got. A generator body gets this for free, written as the yield expression's result; by hand, next needs a parameter and a state check to do the same job.",
        purpose: "Watch the state machine hand \"first\" out, then take 99 in on the resume.",
        code: `function makeEcho() {
  var state = "atFirst"; // parked at: var got = yield "first";
  var got = undefined;
  return {
    next: function (arg) {
      if (state === "atFirst") {
        state = "afterFirst";
        return { value: "first", done: false }; // hands "first" out
      }
      if (state === "afterFirst") {
        state = "done";
        got = arg; // the resume: the parked line's value arrives now
        console.log("received: " + got);
        return { value: "second", done: false };
      }
      return { value: undefined, done: true };
    }
  };
}
var gen = makeEcho();
console.log(gen.next().value); // -> first
console.log(gen.next(99).value); // -> received: 99, then second
console.log(gen.next().done); // -> true`,
        codeFocus: { start: 10, end: 15, label: "the resume branch: arg lands in got" },
        check: {
          q: "In makeEcho, which next() call's argument lands in got?",
          options: ["The second call, the resume: the first call only hands \"first\" out","The first call: got is set when \"first\" is handed out","Both calls write into got","Neither: got stays undefined"],
          answer: 0,
          why: "The first next() reaches the parked line and hands \"first\" out; got is assigned only when the second next(99) resumes past that line, exactly like the yield version.",
        },
      },
      {
        heading: "Iterable and iterator are two separate protocols",
        text: "An iterator has next(), which returns { value, done }. An iterable has a method under Symbol.iterator, a well-known key: a built-in Symbol key the engine and the protocols agree to look up, rather than a string name anyone could overwrite. Calling that method returns an iterator. The protocols are independent: an array is iterable but not an iterator, a hand-written object with only next() is an iterator but not iterable, and a generator object is both because its Symbol.iterator method returns itself. for...of starts from an iterable, calls Symbol.iterator once, then calls next() until done is true.",
        purpose: "Classify three objects by which protocol method each one actually has.",
        code: `var arr = [10, 20];
var iteratorOnly = {
  next: function () { return { value: 1, done: false }; }
};
function* demo() { yield 1; }
var gen = demo();
console.log(typeof arr.next, typeof arr[Symbol.iterator]);
// -> undefined function, iterable only
console.log(typeof iteratorOnly.next, typeof iteratorOnly[Symbol.iterator]);
// -> function undefined, iterator only
console.log(typeof gen.next, typeof gen[Symbol.iterator]);
// -> function function, both protocols
console.log(gen[Symbol.iterator]() === gen); // -> true, one-shot`,
        check: {
          q: "An object has next() but no Symbol.iterator method. What is it?",
          options: ["An iterator, but not an iterable: for...of cannot start from it","An iterable, but not an iterator","Both: next() automatically supplies Symbol.iterator","Neither: an iterator must have both methods"],
          answer: 0,
          why: "next() satisfies the iterator protocol. Symbol.iterator is the separate iterable protocol, and for...of needs that method to obtain an iterator.",
        },
      },
      {
        heading: "An infinite iterator never reaches done",
        text: "Nothing in the iterator protocol requires done: an id iterator can hand out values forever. It is an iterator because it has next(), even though it has no Symbol.iterator method; that missing method only means it is not iterable, so for...of cannot start from it. The consumer decides when to stop pulling, which is why infinite iterators are safe as long as nothing walks them blindly.",
        purpose: "Watch three pulls from a machine that never says done.",
        code: `function makeIdIterator() {
  var n = 0;
  return {
    next: function () {
      n = n + 1;
      return { value: n, done: false }; // done never arrives
    }
  };
}
var idIterator = makeIdIterator();
console.log(idIterator.next().value); // -> 1
console.log(idIterator.next().value); // -> 2
console.log(idIterator.next().value); // -> 3`,
      },
      {
        heading: "The sugar you'll meet: for...of",
        text: "for (const value of iterable) is the two protocols spelled as a loop: it calls iterable[Symbol.iterator]() once to get an iterator, then calls next() until done is true, binding each value. The return value of a generator never appears as a loop value: it arrives with done: true, and the loop stops. The real form below uses while (!iterationResult.done): while repeats its block while the condition is truthy, here while done is false. Recognize the loop and you can write the protocol calls by hand.",
        purpose: "Watch the protocol calls by hand do the same walk the loop above spells shorter.",
        codeSugar: `function* demo() {
  yield 10;
  yield 20;
  return 99;
}
for (const value of demo()) {
  console.log(value);
}
// -> 10, 20; 99 never appears, it arrived with done: true`,
        code: `function* demo() {
  yield 10;
  yield 20;
  return 99;
}
var iterator = demo()[Symbol.iterator]();
var iterationResult = iterator.next();
while (!iterationResult.done) {
  console.log(iterationResult.value);
  iterationResult = iterator.next();
}
// -> 10, 20; the 99 result has done: true, so the loop stopped`,
        sugarMap: [
          { sugar: "for (const value of demo())", real: "demo()[Symbol.iterator]() once, then next() until done is true" },
          { sugar: "the loop binding value", real: "iterationResult.value, only while done is false" },
        ],
        check: {
          q: "for (const x of gen()) never logs the generator's return value. Why?",
          options: ["The return value arrives in the iteration result where done is true, and the loop stops before binding it","return values are deleted by yield","for...of only reads the first yield","The generator must yield its return value twice"],
          answer: 0,
          why: "for...of binds value only while done is false. The final step carries the return value with done: true, so the loop ends without showing it.",
        },
      },
    ],

    starter: `// Exercise: build a manual generator for 0, 1, 2.
// It should return { value, done } from next() and stop after 2.

function makeThree() {
  // your state machine here
  return {
    next: function () {
      return { value: undefined, done: true };
    }
  };
}

var it = makeThree();
console.log(it.next());
console.log(it.next());
console.log(it.next());
console.log(it.next());`,

    exercise:
      "Build makeThree() that returns an iterator yielding 0, 1, 2 then done. Use only var, function, and a closure-based state machine. Do not use function* or yield.",

    notePrompt: "Separate the factory from the product: what does demo() return, what does yield hand out, and what does the resuming next(arg) hand in?",

    noteTerms: ["iterator", "iterable", "Symbol.iterator", "yield out", "next(arg) in", "{ value, done }"],

    exerciseTask: "Build makeThree() returning an iterator that yields 0, 1, 2, then done.",

    exerciseConstraints: [

      "Use only var, function, and a closure-based state machine.",

      "Do not use function* or yield.",

    ],

    exerciseDoneWhen: [

      "next() returns 0, 1, 2 with done: false.",

      "The fourth next() returns done: true.",

    ],

    solutions: [
      {
        title: "Manual iterator for 0, 1, 2",
        note: "The state variable lives in the closure between .next() calls, exactly like a generator's suspended frame.",
        code: `function makeThree() {
  var state = "start";
  var value = 0;
  return {
    next: function () {
      if (state === "start") {
        state = "running";
        return { value: 0, done: false };
      }
      if (state === "running" && value === 0) {
        value = 1;
        return { value: 1, done: false };
      }
      if (state === "running" && value === 1) {
        value = 2;
        return { value: 2, done: false };
      }
      state = "done";
      return { value: undefined, done: true };
    }
  };
}

var it = makeThree();
console.log(it.next()); // -> { value: 0, done: false }
console.log(it.next()); // -> { value: 1, done: false }
console.log(it.next()); // -> { value: 2, done: false }
console.log(it.next()); // -> { value: undefined, done: true }`,

      },
      {
        title: "Manual id generator (infinite)",
        note: "A while(true) generator is just a state machine that never reaches done.",
        code: `function makeIdIterator() {
  var state = "start";
  var n = 0;
  return {
    next: function () {
      if (state === "start") {
        state = "running";
      }
      var current = n;
      n = n + 1;
      return { value: current, done: false };
    }
  };
}

var ids = makeIdIterator();
console.log(ids.next()); // -> { value: 0, done: false }
console.log(ids.next()); // -> { value: 1, done: false }
console.log(ids.next()); // -> { value: 2, done: false }`,

      },
    ],
    checklist: [
      "function* returns an iterator, it does not run the body yet",
      ".next() runs the body up to the next yield, then suspends",
      ".next() always returns { value, done }",
      "yield hands its value out; the resuming .next(arg) is its result",
      "yield x wraps as { value: x, done: false }; return x wraps as { value: x, done: true }",
      "The generator function is the factory; the returned generator object is the iterator",
      "A generator object's next is inherited through the prototype chain, not an own property",
      "Iterator and iterable are separate protocols: next() makes the first, Symbol.iterator makes the second",
      "for...of gets an iterator from Symbol.iterator, then calls .next() until done is true",
      "All generator state can be written by hand with a closure and a state variable",
      "Symbol.iterator is the well-known key that for...of looks up",
    ],
    realTalk:
      "Generators look like magic, but they are just a compiler trick: the engine turns function* into a state machine and stores your locals on that machine. Writing it by hand with a closure and a state check shows there is nothing hidden, just variables and an if chain.",
    quiz: [
      {
        q: "What does .next() return from a generator iterator?",
        options: ["The yielded value directly", "{ value, done }", "A promise", "undefined"],
        answer: 1,
        why: "The iterator protocol always returns an object { value, done }, never the bare value.",
        tests: "An iterator is an object with a next method",
      },
      {
        q: "var got = yield \"x\"; then gen.next(7) resumes the body. What is got?",
        options: [
          "7, the yield evaluates to the resuming call's argument",
          "\"x\", the yield evaluates to what it handed out",
          "undefined always",
          "An object { value, done }",
        ],
        answer: 0,
        why: "A yield hands its value out first; when a later .next(arg) resumes the body, the yield expression evaluates to arg.",
        tests: "yield is a two-way slot: hands a value out, takes one in",
      },
      {
        q: "When does a generator function body start running?",
        options: ["When the function is called", "When .next() is first called", "When for...of starts", "Immediately on definition"],
        answer: 1,
        why: "Calling a generator function only creates the iterator. The body runs on the first .next().",
        tests: "function* is a factory for iterators",
      },
      {
        q: "What does done: true mean?",
        options: ["The generator threw an error", "The generator has no more values", "The generator is paused", "The generator is infinite"],
        answer: 1,
        why: "done: true signals the end of iteration; value is typically undefined then.",
        tests: "An iterator is an object with a next method",
      },
      {
        q: "An array has Symbol.iterator but no next method. What is it?",
        options: [
          "Iterable, but not an iterator",
          "Iterator, but not iterable",
          "Both iterator and iterable",
          "Neither until for...of runs",
        ],
        answer: 0,
        why: "Symbol.iterator satisfies the iterable protocol by returning an iterator. The array itself has no next(), so it is not the iterator.",
        tests: "Iterable and iterator are two separate protocols",
      },
      {
        q: "function* demo() { yield 1; } var it = demo(); Which one is the iterator?",
        options: [
          "it, the generator object returned by the call",
          "demo, the generator function itself",
          "Both, each has its own next method",
          "Neither until for...of runs",
        ],
        answer: 0,
        why: "demo is the factory. Calling it returns the generator object, and that object is the iterator with next().",
        tests: "The returned generator object is the iterator",
      },
      {
        q: "What lesson 2 mechanism lets the manual iterator remember its position between .next() calls?",
        options: [
          "A closure over the factory's state variables",
          "A global variable",
          "The object's prototype",
          "localStorage",
        ],
        answer: 0,
        why: "makeIterator's scope holds position; each next() closes over it and updates it. The same binding survival as the lesson 2 counter.",
        tests: "Closures keep the binding alive",
      },
      {
        q: "var twin = it; (it is an iterator). twin.next(), what happens to its position?",
        options: [
          "It advances too, = copied the reference; one iterator, two names",
          "Nothing, twin got a copy",
          "The position resets",
          "An error, iterators cannot be aliased",
        ],
        answer: 0,
        why: "The iterator is an object, so = copied the reference. twin.next() and it.next() pull from the same position, two names cannot make two machines.",
        tests: "= copies the reference for objects and arrays",
      },
    ],
  },
  {
    id: 15,
    title: "Capstone: Build EventEmitter and Module from Primitives",
    goal: "Build an EventEmitter with prototype methods and an IIFE module, all without class or import.",
    tier: 0,
    sugarReplaces: "imported EventEmitter, class syntax, import/export",
    intro:
      "The capstone: an EventEmitter and a module built from the primitives the whole course taught. The constructor owns storage, the prototype owns methods, apply forwards arguments, and closures remember private state. Nothing here is new, it is earlier pieces, assembled into two real tools.",
    sugarPreview: {
      text: "In everyday code you import a ready-made EventEmitter and register a listener with once. You also split code into modules with export and import: export marks a name other files can import, and import brings such names into this file. The string after from is the module specifier, where the import loads from: node:events names Node's built-in events module, while ./counter.js names a nearby file. count += 1 is count = count + 1. The lesson below builds both tools from primitives so you can see what the sugar is doing for you.",
      code: `// counter.js
export function createCounter() {
  let count = 0;
  return function nextCount() {
    count += 1;
    return count;
  };
}

// main.js
import { EventEmitter } from "node:events";
import { createCounter } from "./counter.js";

const readyEmitter = new EventEmitter();
const nextCount = createCounter();

readyEmitter.once("ready", () => {
  console.log("ready listener ran", nextCount());
});

readyEmitter.emit("ready"); // -> ready listener ran 1
readyEmitter.emit("ready"); // -> nothing: once removed the listener`,
    },
    concepts: [
      {
        heading: "The constructor owns storage; the prototype owns methods",
        text: "EventEmitter starts with the split every prototype lesson teaches: this.events = {} in the constructor gives each emitter its own listener map, event name as key, array of waiting functions as value. Methods such as on live on the prototype, one shared copy; emit, off and once join it next. The list line uses lesson 7's || fallback: this.events[event] || [] keeps a stored list, or falls back to a new empty array for a first listener. A listener is a callback registered for an event; it checks nothing itself. on registers it, emit triggers it.",
        purpose: "Watch two emitters keep separate listener maps through shared methods.",
        code: `function Emitter() { this.events = {}; }
Emitter.prototype.on = function (event, listener) {
  var list = this.events[event] || [];
  list[list.length] = listener;
  this.events[event] = list;
};
var a = new Emitter();
var b = new Emitter();
a.on("ping", function () {});
console.log(a.events.ping.length); // -> 1
console.log(b.events.ping); // -> undefined, b has its own map`,
      },
      {
        heading: "emit forwards arguments with apply",
        text: "emit declares only the parameter event, yet callers pass more arguments. Every call receives arguments, lesson 3's array-like holding all that arrived. Read Array.prototype.slice.call(arguments, 1) as method borrowing: slice is stored on Array.prototype (lesson 8), and arr.slice(1) copies from index 1 into a new true array. arguments has no slice of its own, not being an array, so .call(arguments, 1) borrows the function: call (lesson 4) runs slice with this set to arguments and 1 as its argument. slice needs only length and indexes, which arguments has, so the tail copies into a true array. apply then spreads it into each listener.",
        purpose: "Watch slice borrowed with call turn the extra arguments into a true array, then reach a listener intact.",
        code: `function Emitter() { this.events = {}; }
Emitter.prototype.on = function (event, listener) {
  var list = this.events[event] || [];
  list[list.length] = listener;
  this.events[event] = list;
};
Emitter.prototype.emit = function (event) {
  var args = Array.prototype.slice.call(arguments, 1);
  var list = this.events[event] || [];
  for (var i = 0; i < list.length; i = i + 1) {
    list[i].apply(this, args);
  }
};
var emitter = new Emitter();
emitter.on("order", function (item, count, note) {
  console.log(item + " x" + count + " (" + note + ")");
});
emitter.emit("order", "coffee", 2, "urgent"); // -> coffee x2 (urgent)`,
        codeFocus: { start: 7, end: 14, label: "emit: slice the extra arguments, apply them into each listener" },
      },
      {
        heading: "off rebuilds the list instead of removing in place",
        text: "splice is the array method that removes or inserts in place: list.splice(index, 1) deletes one item and shifts later items down. Removing while iterating shifts indexes under your feet. Emitter.prototype.off avoids splice and the whole problem by building a kept array with every listener that is not the exact reference being removed, then swapping it in. That exact-reference removal is what once relies on next, when its wrapper removes itself.",
        purpose: "Watch the real off method rebuild one event list without the removed listener.",
        code: `function Emitter() { this.events = {}; }
Emitter.prototype.on = function (event, listener) {
  var list = this.events[event] || [];
  list[list.length] = listener;
  this.events[event] = list;
};
Emitter.prototype.off = function (event, listenerToRemove) {
  var list = this.events[event] || [];
  var kept = [];
  for (var i = 0; i < list.length; i = i + 1) {
    if (list[i] !== listenerToRemove) { kept[kept.length] = list[i]; }
  }
  this.events[event] = kept;
};
var emitter = new Emitter();
function readyListener() {}
emitter.on("ready", readyListener);
emitter.off("ready", readyListener);
console.log(emitter.events.ready.length); // -> 0, exact reference removed`,
        codeFocus: { start: 7, end: 15, label: "off: rebuild the list without the exact reference" },
      },
      {
        heading: "once: react to the first emit only",
        text: "The goal of once is to react to the first occurrence of an event and ignore every later occurrence: run setup when a connection first becomes ready, even if ready is emitted again. This concept is stage one, registration. once(event, originalListener) registers now and waits: it does not run originalListener, and it does not watch for a state. Defining var wrapper = function () { ... } only creates that function and assigns it to the wrapper binding. Then this.on(event, wrapper) puts the wrapper, not originalListener, in the list, while the wrapper's closure remembers originalListener. A later emit(event) is the trigger, with event selecting which listener list to call.",
        purpose: "Stage one: watch registration store one wrapper and run nothing yet.",
        code: `function Emitter() { this.events = {}; }
Emitter.prototype.on = function (event, listener) {
  var list = this.events[event] || [];
  list[list.length] = listener;
  this.events[event] = list;
};
Emitter.prototype.off = function (event, listenerToRemove) {
  var list = this.events[event] || [];
  var kept = [];
  for (var i = 0; i < list.length; i = i + 1) {
    if (list[i] !== listenerToRemove) { kept[kept.length] = list[i]; }
  }
  this.events[event] = kept;
};
Emitter.prototype.once = function (event, originalListener) {
  var self = this;
  // Define the wrapper. Its body does not run yet.
  var wrapper = function () {
    // First emit reaches here: remove wrapper, then run listener.
    self.off(event, wrapper);
    originalListener.apply(self, arguments);
  };
  // Register the wrapper now. originalListener is not in the list.
  this.on(event, wrapper);
};
var emitter = new Emitter();
console.log("registering");
emitter.once("ready", function (readyMessage) {
  console.log("ready listener ran: " + readyMessage);
});
console.log(emitter.events.ready.length); // -> 1 wrapper waiting
// -> registering, then 1; the listener has not run`,
        codeFocus: { start: 16, end: 26, label: "once: define the wrapper, register the wrapper" },
        check: {
          q: "Immediately after emitter.once(\"ready\", originalListener), before any emit, what has happened?",
          options: ["The wrapper is stored in events.ready; originalListener has not run","originalListener has already run once","originalListener is stored in events.ready","once is watching for the ready state by itself"],
          answer: 0,
          why: "once only registers. Defining the wrapper does not run its body, and this.on(event, wrapper) stores the wrapper while its closure remembers originalListener. The first emit(event) triggers the wrapper, which removes itself before calling originalListener.",
        },
      },
      {
        heading: "The first emit runs the wrapper, which removes itself",
        text: "Stage two, the trigger. On the first emit, the wrapper body finally runs. By then the wrapper binding points at the wrapper itself, so self.off(event, wrapper) removes it from the list before originalListener runs. Removing first matters: if originalListener emitted the same event again, the wrapper is already gone, so it cannot re-enter itself. The second emit then finds an empty list and calls nobody. That is the whole design: register a self-removing stand-in, because the list must hold something removable by exact reference, and originalListener alone has no removal step inside it.",
        purpose: "Stage two: watch the first emit run the listener once, and the second emit find nobody.",
        code: `function Emitter() { this.events = {}; }
Emitter.prototype.on = function (event, listener) {
  var list = this.events[event] || [];
  list[list.length] = listener;
  this.events[event] = list;
};
Emitter.prototype.off = function (event, listenerToRemove) {
  var list = this.events[event] || [];
  var kept = [];
  for (var i = 0; i < list.length; i = i + 1) {
    if (list[i] !== listenerToRemove) { kept[kept.length] = list[i]; }
  }
  this.events[event] = kept;
};
Emitter.prototype.emit = function (event) {
  var args = Array.prototype.slice.call(arguments, 1);
  var list = this.events[event] || [];
  for (var i = 0; i < list.length; i = i + 1) {
    list[i].apply(this, args);
  }
};
Emitter.prototype.once = function (event, originalListener) {
  var self = this;
  // Define the wrapper. Its body does not run yet.
  var wrapper = function () {
    // First emit reaches here: remove wrapper, then run listener.
    self.off(event, wrapper);
    originalListener.apply(self, arguments);
  };
  // Register the wrapper now. originalListener is not in the list.
  this.on(event, wrapper);
};
var emitter = new Emitter();
emitter.once("ready", function (readyMessage) {
  console.log("ready listener ran: " + readyMessage);
});
console.log("first emit");
emitter.emit("ready", "connected");
console.log("second emit");
emitter.emit("ready", "connected again");
console.log(emitter.events.ready.length); // -> 0 wrapper removed
// -> first emit, ready listener ran: connected, second emit, 0`,
        codeFocus: { start: 24, end: 34, label: "the wrapper body: remove itself, then run the original" },
        check: {
          q: "Why does the wrapper remove itself before calling originalListener, not after?",
          options: ["If originalListener emits the same event again, the wrapper is already gone and cannot re-enter itself","off only works before a listener runs","Removing after would delete originalListener from the list","The order makes no difference"],
          answer: 0,
          why: "Remove-first closes the re-entry path: a nested emit of the same event during originalListener finds an empty list. It also guarantees once even if originalListener throws.",
        },
      },
      {
        heading: "The sugar you'll meet: class puts methods on the prototype",
        text: "The modern spelling maps onto this lesson's machine: class Emitter puts on and emit on Emitter.prototype, one shared copy, and the constructor body is the storage owner, this.events = {} per emitter. A subclass written class MyEmitter extends EventEmitter is the prototype link from lesson 5. The emit line previews the next concept's forwarding spellings: ...args in the parameter list collects the extra arguments into an array, and listener(...args) in the call spreads that array back out as separate arguments; the next concept maps both to slice.call and apply. Recognize the class body as prototype assignments spelled shorter.",
        purpose: "Watch the prototype form do the same jobs the class above spells shorter.",
        codeSugar: `class Emitter {
  constructor() { this.events = {}; }
  on(event, listener) {
    if (!this.events[event]) { this.events[event] = []; }
    this.events[event].push(listener);
  }
  emit(event, ...args) {
    for (const listener of this.events[event] || []) {
      listener(...args);
    }
  }
}
const emitter = new Emitter();
emitter.on("order", (item, count) => console.log(item + " x" + count));
emitter.emit("order", "coffee", 2); // -> coffee x2`,
        code: `function Emitter() { this.events = {}; }
Emitter.prototype.on = function (event, listener) {
  var list = this.events[event] || [];
  list[list.length] = listener;
  this.events[event] = list;
};
Emitter.prototype.emit = function (event) {
  var args = Array.prototype.slice.call(arguments, 1);
  var list = this.events[event] || [];
  for (var i = 0; i < list.length; i = i + 1) {
    list[i].apply(this, args);
  }
};
var emitter = new Emitter();
emitter.on("order", function (item, count) {
  console.log(item + " x" + count);
});
emitter.emit("order", "coffee", 2); // -> coffee x2`,
        sugarMap: [
          { sugar: "class Emitter { on(event, listener) { ... } }", real: "Emitter.prototype.on = function (event, listener) { ... }" },
          { sugar: "constructor() { this.events = {}; }", real: "function Emitter() { this.events = {}; }" },
          { sugar: "class MyEmitter extends EventEmitter", real: "the prototype link from lesson 5" },
        ],
        check: {
          q: "You meet class Emitter { on(event, listener) { ... } } in real code. Where does on live?",
          options: ["On Emitter.prototype, one shared copy for all emitters","Copied into every emitter the constructor builds","On the global object","Inside this.events, beside the listener lists"],
          answer: 0,
          why: "class methods are prototype methods spelled shorter. The constructor body owns per-emitter storage; the class body owns the shared methods.",
        },
      },
      {
        heading: "The sugar you'll meet: rest and spread forward arguments",
        text: "Two spellings do emit's forwarding job. Rest, ...args in the parameter list, collects the extra arguments into a true array. Spread, listener(...args) in the call, passes that array back out one argument at a time. Together they are concept 2's arguments, slice.call and apply, spelled shorter. The same pair spells the once wrapper: const wrapper = (...args) => { this.off(event, wrapper); originalListener(...args); }; the arrow also keeps this, so no var self = this is needed.",
        purpose: "Watch slice.call plus apply do the same forwarding rest and spread spell shorter.",
        codeSugar: `function emitTo(listener, ...args) {
  listener(...args);
}
emitTo(
  (item, count) => console.log(item + " x" + count),
  "coffee",
  2
);
// -> coffee x2`,
        code: `function emitTo(listener) {
  var forwardedArgs = Array.prototype.slice.call(arguments, 1);
  listener.apply(null, forwardedArgs);
}
emitTo(function (item, count) {
  console.log(item + " x" + count);
}, "coffee", 2);
// -> coffee x2`,
        sugarMap: [
          { sugar: "emit(event, ...args)", real: "Array.prototype.slice.call(arguments, 1) to collect the extras" },
          { sugar: "listener(...args)", real: "listener.apply(this, forwardedArgs) to spread them back out" },
          { sugar: "const wrapper = (...args) => { ... }", real: "var wrapper = function () { ... } plus var self = this for the closure" },
        ],
        check: {
          q: "You meet emit(event, ...args) { listener(...args); } in real code. What machine is that?",
          options: ["arguments minus the event name, forwarded into the listener: slice.call plus apply, spelled shorter","A new kind of event that only classes can emit","The listener receiving one array argument","apply with this locked by bind"],
          answer: 0,
          why: "Rest collects the extra arguments into an array and spread passes them back out one by one: concept 2's arguments, slice.call and apply in modern spelling.",
        },
      },
      {
        heading: "The sugar you'll meet: import and export",
        text: "A module exports names and another file imports them. The IIFE below is the same shape built by hand: a function runs once, its locals stay private inside the closure, and the returned object is the export list. When you meet export function on(...) in one file and import { on } in another, read it as: someone built this object of functions and handed it over, with everything not returned kept hidden.",
        purpose: "Watch an IIFE return only its public names and keep the rest private.",
        codeSugar: `// bus.js, the file that owns the state
const listeners = [];
export function on(listener) { listeners.push(listener); }
export function emit() {
  for (const listener of listeners) { listener(); }
}

// main.js, the file that uses it
import { on, emit } from "./bus.js";
on(() => console.log("ping"));
emit(); // -> ping`,
        code: `var bus = (function () {
  var listeners = []; // private: only the returned functions reach it
  function on(listener) { listeners[listeners.length] = listener; }
  function emit() {
    for (var i = 0; i < listeners.length; i = i + 1) { listeners[i](); }
  }
  return { on: on, emit: emit }; // the export list
})();
bus.on(function () { console.log("ping"); });
bus.emit(); // -> ping
console.log(typeof bus.listeners); // -> undefined, not exported`,
        sugarMap: [
          { sugar: "export function on(listener) { ... }", real: "on in the object the IIFE returns" },
          { sugar: "import { on, emit } from \"./bus.js\"", real: "var bus = (function () { ... })(); then bus.on, bus.emit" },
          { sugar: "unexported module locals", real: "closure variables never returned" },
        ],
        check: {
          q: "In the IIFE version, why can outside code not touch listeners?",
          options: ["It lives in the closure and was never returned: only on and emit were exported","Arrays are private by default","The parentheses hide it from the parser","emit deletes it after running"],
          answer: 0,
          why: "The returned object is the whole public surface. Everything else stays in the closure, exactly like a module's unexported locals.",
        },
      },
    ],

    starter: `// Exercise: add once(event, fn) to EventEmitter.
// The listener runs exactly once, then removes itself.

function EventEmitter() {
  this.events = {};
}

EventEmitter.prototype.on = function (event, listener) {
  if (typeof this.events[event] !== "object") {
    this.events[event] = [];
  }
  this.events[event][this.events[event].length] = listener;
  return this;
};

EventEmitter.prototype.off = function (event, listener) {
  if (typeof this.events[event] !== "object") { return this; }
  var listeners = this.events[event];
  var next = [];
  for (var i = 0; i < listeners.length; i = i + 1) {
    if (listeners[i] !== listener) { next[next.length] = listeners[i]; }
  }
  this.events[event] = next;
  return this;
};

EventEmitter.prototype.emit = function (event) {
  var args = Array.prototype.slice.call(arguments, 1);
  var listeners = this.events[event];
  if (typeof listeners !== "object") { return false; }
  for (var i = 0; i < listeners.length; i = i + 1) {
    listeners[i].apply(this, args);
  }
  return true;
};

EventEmitter.prototype.once = function (event, listener) {
  // your wrapper here
  return this;
};

var ee = new EventEmitter();
ee.once("ready", function (value) {
  console.log("once " + value);
});
ee.emit("ready", 1);
ee.emit("ready", 2);`,

    exercise:
      "Extend EventEmitter with once(event, fn) that removes itself after the first call. Use prototypes and a closure wrapper.",

    notePrompt: "Stage by stage: what does once store at registration, what runs at the first emit, and why does the wrapper remove itself before calling the original?",

    noteTerms: ["listener list", "wrapper", "exact-reference removal", "emit trigger", "closure state", "export list"],

    exerciseTask: "Extend EventEmitter with once(event, fn) that removes itself after the first call.",

    exerciseConstraints: [

      "Use prototypes and a closure wrapper.",

      "Register the wrapper, not the original listener.",

    ],

    exerciseDoneWhen: [

      "The listener runs on the first emit with the emitted arguments.",

      "The second emit does not run it again.",

    ],
    solutions: [
      {
        title: "once with a self-removing wrapper",
        note: "The wrapper is registered, not the original listener. That is why off can find and remove it before invoking the real function.",
        code: `function EventEmitter() {
  this.events = {};
}
EventEmitter.prototype.on = function (event, listener) {
  var list = this.events[event];
  if (typeof list !== "object") { list = []; this.events[event] = list; }
  list[list.length] = listener;
  return this;
};
EventEmitter.prototype.off = function (event, listener) {
  var current = this.events[event];
  if (typeof current !== "object") { return this; }
  var next = [];
  for (var i = 0; i < current.length; i = i + 1) {
    if (current[i] !== listener) { next[next.length] = current[i]; }
  }
  this.events[event] = next;
  return this;
};
EventEmitter.prototype.emit = function (event) {
  var args = Array.prototype.slice.call(arguments, 1);
  var listeners = this.events[event];
  if (typeof listeners !== "object") { return false; }
  for (var i = 0; i < listeners.length; i = i + 1) {
    listeners[i].apply(this, args);
  }
  return true;
};

EventEmitter.prototype.once = function (event, listener) {
  var self = this;
  var wrapper = function () {
    self.off(event, wrapper);
    listener.apply(self, arguments);
  };
  this.on(event, wrapper);
  return this;
};

var ee = new EventEmitter();
ee.once("ready", function (value) {
  console.log("once " + value); // -> once 1
});
ee.emit("ready", 1);
ee.emit("ready", 2);
ee.emit("ready", 3);
console.log(ee.events.ready.length); // -> 0`,

      },
    ],
    checklist: [
      "Let the constructor own the storage",
      "Put every method on the prototype",
      "Forward emit arguments with apply",
      "Rebuild the listener array in off",
      "Register the wrapper, not the original, in once",
      "The wrapper removes itself before calling the original, so a re-emit cannot re-enter it",
      "Keep module state private in a closure and export only the API",
    ],
    realTalk:
      "Node's EventEmitter has more methods and edge cases, but the core is exactly this lesson: an object of arrays and a loop that applies each listener, the function waiting for its event. A module is the same closure idea at file scale: private state inside, a small public API outside.",
    quiz: [
      {
        q: "How does emit forward extra arguments?",
        options: ["With arguments.slice", "With Array.prototype.slice.call(arguments, 1) and apply", "With rest parameters", "It cannot"],
        answer: 1,
        why: "arguments is array-like and has no slice method of its own. Array.prototype.slice.call(arguments, 1) borrows the slice function from Array.prototype and runs it with this set to arguments, copying from index 1 into a true array; apply then spreads that array into each listener.",
        tests: "emit forwards arguments with apply",
      },
      {
        q: "Why does off build a new array?",
        options: ["It is required by the engine", "To avoid mutating while iterating and keep the logic explicit", "To sort listeners", "To clear all events"],
        answer: 1,
        why: "Rebuilding keeps the removal visible and avoids index-shifting bugs while looping.",
        tests: "off rebuilds the list instead of removing in place",
      },
      {
        q: "What does once register?",
        options: ["The original listener", "A wrapper that removes itself then calls the listener", "A copy of the emitter", "A promise"],
        answer: 1,
        why: "The wrapper has a reference to the emitter and to itself, so it can off(event, wrapper) before the real call.",
        tests: "once: react to the first emit only",
      },
      {
        q: "Inside emitter.once's wrapper, why capture var self = this instead of relying on this.off(event, wrapper)?",
        options: [
          "emit happens to call listeners with apply(this, ...), but self keeps the emitter explicit even if the wrapper is called another way",
          "this is undefined inside object methods",
          "off only accepts captured references",
          "self is faster than this",
        ],
        answer: 0,
        why: "This lesson emit uses apply(this, forwardedArgs), so this inside the wrapper is the emitter. Capturing self makes that dependency explicit and keeps off and the original listener aimed at the same emitter even if calling code changes.",
        tests: "var self = this keeps the call site's this",
      },
      {
        q: "In the IIFE module, what is the export list?",
        options: [
          "The returned object, holding only the public names",
          "Every local variable in the closure",
          "The function name",
          "The global object",
        ],
        answer: 0,
        why: "The IIFE returns an object with the public API. Locals that are not returned stay private in the closure, like unexported module names.",
        tests: "The sugar you'll meet: import and export",
      },
    ],
  },
  {
    id: 16,
    title: "Alias, Shallow Copy & Deep Copy: Shared or New Branches",
    goal: "See that = shares the shell, shallow copy copies only the shell, and deep copy clones every branch.",
    tier: 0,
    sugarReplaces: "{...a}, structuredClone(a)",
    intro:
      "Assigning an object never copies it, it copies the reference, so both names hold one shell. A shallow copy builds a new shell but shares every branch inside. A deep copy recurses until nothing is shared. The shell analogy makes all three permanent: two names on one shell, a new shell with old branches, or a new shell with new branches.",
    sugarPreview: {
      text: "In everyday code spread makes a shallow copy and structuredClone makes a deep copy, and the lesson below takes apart which branches each one shares or clones.",
      code: `const originalSettings = { theme: { isDark: false }, tags: ["dev"] };
const shallowCopy = { ...originalSettings };
const deepCopyResult = structuredClone(originalSettings);
shallowCopy.theme.isDark = true;
deepCopyResult.tags.push("deep");
console.log(originalSettings.theme.isDark); // -> true, branch shared
console.log(originalSettings.tags); // -> ["dev"], deep branch cloned`,
    },
    concepts: [
      {
        heading: "= shares the shell",
        text: "Assigning an object copies the reference: both names point at one shell. Change through either name and the other sees it. There is no such thing as a copy until you explicitly build one.",
        purpose: "Watch one rename flow through both names, one shell.",
        code: `var original = { name: "Ada", tags: ["dev", "js"] };
var alias = original;
alias.name = "Grace";
console.log(original.name); // -> Grace, same shell
console.log(alias === original); // -> true, still one object`,
        diagram: "reference-shell",
        diagramTitle: "Alias: two names, one shell",
        diagramCaption: "alias = original copied the reference, not the object. Renaming through alias changes the one shared shell, so original.name reads Grace too.",
        diagramLabels: ["original", "alias = original", "one shared object: name Grace, tags dev/js"],
      },
      {
        heading: "A shallow copy builds a new shell, same branches",
        text: "A shallow copy allocates a new object and copies each top-level property. Primitives copy by value, so the top levels disconnect. Every nested object or array copies by reference: the new shell holds the same branches inside.",
        purpose: "Watch the top level disconnect while the nested array stays shared.",
        code: `var original = { name: "Ada", tags: ["dev", "js"] };
var shallowCopy = { name: original.name, tags: original.tags };
shallowCopy.name = "Alan";
shallowCopy.tags[shallowCopy.tags.length] = "copy";
console.log(original.name); // -> Ada, primitive copied by value
console.log(original.tags); // -> ["dev", "js", "copy"], branch shared
console.log(shallowCopy.tags === original.tags); // -> true`,
        diagram: "shallow-copy",
        diagramTitle: "Shallow copy: new shell, shared tags branch",
        diagramCaption: "The copy has its own name, so renaming it leaves original.name as Ada. Both shells hold a reference to the same tags array, so pushing through the copy is visible in the original.",
        diagramLabels: ["original shell: name Ada", "shallow copy shell: name Alan", "shared tags array: dev, js, copy"],
        check: {
          q: "After a shallow copy, renaming shallowCopy.name to \"Alan\", what does original.name read?",
          options: ["Ada: primitives copied by value into the new shell","Alan: the names are linked","undefined","An error"],
          answer: 0,
          why: "Top-level primitives were copied by value, so the shells are separate. Only the nested branch (tags) is shared, because that property holds a reference.",
        },
      },
      {
        heading: "Side by side: = shares the shell, spread builds one",
        text: "The difference is which shell each name reaches. With =, alias and original are two names for one shell, so replacing a top-level property through alias changes original. Spread builds a new shell and copies top-level properties into it: the own enumerable ones, directly on original and flagged enumerable (lesson 6), including Symbol keys, while inherited and non-enumerable properties stay behind. So replacing a top-level property on shallowCopy only changes the new shell. Both still share the nested branch object until that branch is cloned, so mutating inside branch is visible through every name.",
        purpose: "Compare identity first, then top-level replacement, then mutation inside the shared branch.",
        codeSugar: `const original = { top: 1, branch: { count: 1 } };
const alias = original;
const shallowCopy = { ...original };
console.log(alias === original, shallowCopy === original); // -> true false
console.log(shallowCopy.branch === original.branch); // -> true, branch shared
shallowCopy.top = 99; // replace a top-level property in the new shell
console.log(original.top); // -> 1, replacement stayed in the copy
shallowCopy.branch.count = 2; // mutate inside the shared branch
console.log(original.branch.count); // -> 2, mutation is shared
alias.top = 7; // replace through the alias, same shell
console.log(original.top); // -> 7, alias writes land on original`,
        code: `var original = { top: 1, branch: { count: 1 } };
var alias = original;
var shallowCopy = { top: original.top, branch: original.branch };
console.log(alias === original, shallowCopy === original); // -> true false
console.log(shallowCopy.branch === original.branch); // -> true, branch shared
shallowCopy.top = 99; // replace a top-level property in the new shell
console.log(original.top); // -> 1, replacement stayed in the copy
shallowCopy.branch.count = 2; // mutate inside the shared branch
console.log(original.branch.count); // -> 2, mutation is shared
alias.top = 7; // replace through the alias, same shell
console.log(original.top); // -> 7, alias writes land on original`,
        sugarMap: [
          { sugar: "const shallowCopy = { ...original }", real: "a new {} with each top-level property copied across" },
          { sugar: "const alias = original", real: "the same assignment: one shell, two names, no copy at all" },
        ],
        table: {
          caption: "Alias versus shallow copy: what changes original when you write through copied. Read each row as one operation, then compare the two columns.",
          columns: ["Operation on copied", "copied = original (alias)", "copied = { ...original } (shallow copy)"],
          rows: [
            ["copied === original", "true", "false"],
            ["copied.branch === original.branch", "true", "true"],
            ["Change primitive: copied.top = 99", "Changes original.top", "Keeps original.top as 1"],
            ["Reassign nested key: copied.branch = { count: 9 }", "Changes original.branch", "Keeps original.branch as { count: 1 }"],
            ["Mutate inside nested: copied.branch.count = 2", "Changes original.branch.count", "Changes original.branch.count"],
          ],
        },
        check: {
          q: "After const copied = { ...original }; copied.branch = { count: 9 };, what is original.branch.count?",
          options: ["1: replacing a top-level key only changes the new shell","9: spread shares the shell","undefined","An error"],
          answer: 0,
          why: "Spread built a new shell, so assigning copied.branch replaces the branch reference in that shell only. Mutating copied.branch.count before reassignment would still be shared.",
        },
      },
      {
        heading: "A deep copy clones every branch",
        text: "A deep copy recurses: the function calls itself on every nested value. Its first line is lesson 7's || inside a condition: valueToCopy === null || typeof valueToCopy !== \"object\" is truthy when either side is truthy, so null and every primitive return as-is, and short-circuiting means the typeof side is not even evaluated once the null side is true. Primitives copy as-is, arrays clone element by element, plain objects clone key by key. Array.isArray(valueToCopy) is the built-in yes or no test that tells an array branch from a plain-object branch, which typeof cannot do. Nothing is shared afterwards, so changing the copy can never reach the original, at any depth.",
        purpose: "Watch the deep clone mutate freely while the original stands still.",
        code: `function deepCopy(valueToCopy) {
  if (valueToCopy === null || typeof valueToCopy !== "object") {
    return valueToCopy; // primitives: nothing to clone
  }
  if (Array.isArray(valueToCopy)) {
    var clonedArray = [];
    for (var i = 0; i < valueToCopy.length; i = i + 1) {
      clonedArray[clonedArray.length] = deepCopy(valueToCopy[i]);
    }
    return clonedArray;
  }
  var clonedObject = {};
  var keys = Object.keys(valueToCopy);
  for (var k = 0; k < keys.length; k = k + 1) {
    clonedObject[keys[k]] = deepCopy(valueToCopy[keys[k]]);
  }
  return clonedObject;
}
var original = { name: "Ada", tags: ["dev"] };
var deepCopyResult = deepCopy(original);
deepCopyResult.tags[deepCopyResult.tags.length] = "deep";
console.log(original.tags); // -> ["dev"], untouched at depth
console.log(deepCopyResult.tags === original.tags); // -> false`,
        codeFocus: { start: 1, end: 18, label: "the recursion: clone every branch, return primitives as-is" },
        diagram: "deep-copy",
        diagramTitle: "Deep copy: nothing shared",
        diagramCaption: "deepCopy cloned the tags array as well as the shell. Pushing deep into the copy's tags cannot reach the original tags array.",
        diagramLabels: ["original: name Ada, tags dev", "deep copy: name Ada, tags dev/deep", "two separate tags arrays"],
      },
      {
        heading: "JSON.parse(JSON.stringify) is not a deep copy",
        text: "Date is the built-in constructor for a moment in time: new Date(\"2024-01-01\") creates a Date object. JSON is a text format, and its tools run opposite ways: JSON.stringify(value) converts object to JSON text, JSON.parse(text) converts text back to a value. The shortcut goes object to text to object, so only what text can represent survives. A Date cannot survive as a Date: stringify writes an ISO string, standard date-time text like \"2024-01-01T00:00:00.000Z\" (T separates date and time, Z is UTC), and parse sees only a string. undefined and functions fail the same trip; a circular reference, an object referring back to itself, makes stringify throw.",
        purpose: "Watch stringify turn the object into JSON text with an ISO string, then parse return text values, not a Date.",
        code: `var source = {
  createdAt: new Date("2024-01-01"),
  note: undefined,
  run: function () {}
};
var jsonText = JSON.stringify(source); // object to JSON text
console.log(jsonText);
// -> {"createdAt":"2024-01-01T00:00:00.000Z"} only
var jsonResult = JSON.parse(jsonText); // JSON text back to an object
console.log(Object.keys(jsonResult)); // -> ["createdAt"] only
console.log(jsonResult.createdAt); // -> 2024-01-01T00:00:00.000Z, an ISO string
console.log(typeof jsonResult.createdAt); // -> string, not a Date`,
        check: {
          q: "Why does the JSON shortcut drop the run function?",
          options: ["JSON.stringify only writes what JSON can represent; functions are not","Functions are private","JSON runs the function first","run was not enumerable"],
          answer: 0,
          why: "JSON.stringify converts object to text, and JSON text has no way to represent a function or undefined, so stringify skips them. JSON.parse converts that text back, but what the text never held cannot return. The JSON shortcut is a format conversion, not a copy.",
        },
      },
      {
        heading: "The sugar you'll meet: spread builds a shallow shell",
        text: "{ ...original } builds the new shell and copies each own enumerable top-level property across, inherited and non-enumerable staying behind: a shallow copy, branches still shared. Recognize which shell the spelling builds and the behaviour follows: top-level writes stay in the copy, nested writes are shared.",
        purpose: "Watch the manual shell-building do the same job the spread above hides.",
        codeSugar: `const original = { name: "Ada", tags: ["dev"] };
const shallowCopy = { ...original };
shallowCopy.tags.push("shallow");
console.log(original.tags); // -> ["dev", "shallow"], branch shared`,
        code: `var original = { name: "Ada", tags: ["dev"] };
var shallowCopy = { name: original.name, tags: original.tags };
shallowCopy.tags[shallowCopy.tags.length] = "shallow";
console.log(original.tags); // -> ["dev", "shallow"], branch shared`,
        sugarMap: [
          { sugar: "const shallowCopy = { ...original }", real: "a new {} with name and tags copied across, tags by reference" },
        ],
        check: {
          q: "You meet const copy = { ...settings }; copy.theme.dark = true;, what happens to settings.theme.dark?",
          options: ["It becomes true: spread copied the top level, the theme branch is still shared","Nothing: spread is a deep copy","settings is replaced by copy","An error: spread cannot copy nested objects"],
          answer: 0,
          why: "Spread builds a new shell but copies nested objects by reference. Writing through the shared branch is visible from both names.",
        },
      },
      {
        heading: "The sugar you'll meet: structuredClone clones every branch",
        text: "structuredClone(original) is the built-in deep copy for cloneable data: it clones nested objects and arrays and keeps Dates as Dates, but it throws on functions and does not preserve class prototypes. The manual version below is scoped to plain objects and arrays with own enumerable string keys. Same goal, wider built-in: every branch cloned, nothing shared.",
        purpose: "Watch the manual recursion do the same job structuredClone spells in one call.",
        codeSugar: `const original = { name: "Ada", tags: ["dev"] };
const deepCopyResult = structuredClone(original);
deepCopyResult.tags.push("deep");
console.log(original.tags); // -> ["dev"], branch cloned
console.log(deepCopyResult.tags); // -> ["dev", "deep"]`,
        code: `var original = { name: "Ada", tags: ["dev"] };
function deepCopy(valueToCopy) {
  if (valueToCopy === null || typeof valueToCopy !== "object") {
    return valueToCopy; // primitives: nothing to clone
  }
  if (Array.isArray(valueToCopy)) {
    var clonedArray = [];
    for (var i = 0; i < valueToCopy.length; i = i + 1) {
      clonedArray[clonedArray.length] = deepCopy(valueToCopy[i]);
    }
    return clonedArray;
  }
  var clonedObject = {};
  var keys = Object.keys(valueToCopy);
  for (var k = 0; k < keys.length; k = k + 1) {
    clonedObject[keys[k]] = deepCopy(valueToCopy[keys[k]]);
  }
  return clonedObject;
}
var deepCopyResult = deepCopy(original);
deepCopyResult.tags[deepCopyResult.tags.length] = "deep";
console.log(original.tags); // -> ["dev"], branch cloned
console.log(deepCopyResult.tags); // -> ["dev", "deep"]`,
        codeFocus: { start: 2, end: 19, label: "the manual recursion structuredClone replaces" },
        sugarMap: [
          { sugar: "structuredClone(original)", real: "deepCopy(original): recurse into every nested object and array" },
        ],
        check: {
          q: "You meet const copy = structuredClone(settings); copy.theme.dark = true;, what happens to settings.theme.dark?",
          options: ["Nothing: structuredClone cloned the theme branch too","It becomes true: only the shell is new","settings is replaced by copy","An error: structuredClone cannot copy nested objects"],
          answer: 0,
          why: "structuredClone is the built-in deep copy: nested branches are cloned, so writing through the copy cannot reach the original at any depth.",
        },
      },
    ],
    starter: `// Exercise: write deepCopy(obj)\n// It should clone plain objects and arrays recursively.\n// Primitives are returned as-is.\n\nfunction deepCopy(value) {\n  // your recursive copy here\n  return value;\n}\n\nvar original = { a: 1, b: { c: 2 } };\nvar clone = deepCopy(original);\nclone.b.c = 99;\nconsole.log(original.b.c); // should still be 2`,
    exercise:
      "Write deepCopy(value) that returns a fully disconnected copy of plain objects and arrays. Primitives are returned as-is. Use only var, function, Object.keys, Array.isArray, and for loops. Do not use {...} or structuredClone.",
    notePrompt: "Draw the shells: what is shared after =, after a shallow copy, and after a deep copy? Which write proves each one?",
    noteTerms: ["shell", "alias", "shallow copy", "deep copy", "shared branch", "structuredClone"],
    exerciseTask: "Write deepCopy(value) returning a fully disconnected copy of plain objects and arrays; primitives return as-is.",
    exerciseConstraints: [
      "Use only var, function, Object.keys, Array.isArray, and for loops.",
      "Do not use spread or structuredClone.",
    ],
    exerciseDoneWhen: [
      "Mutating a nested value in the clone leaves the original unchanged.",
      "Primitives, arrays and nested objects all copy correctly.",
    ],
    solutions: [
      {
        title: "Manual shallow copy",
        note: "Object.keys lists only own enumerable keys, so the loop copies the top-level shell without pulling in prototype properties.",
        code: `function shallowCopy(obj) {\n  var copy = new Object();\n  var keys = Object.keys(obj);\n  for (var i = 0; i < keys.length; i = i + 1) {\n    copy[keys[i]] = obj[keys[i]];\n  }\n  return copy;\n}\n\nvar original = { name: "Ada", tags: ["dev", "js"] };\nvar shallow = shallowCopy(original);\nconsole.log(shallow.tags === original.tags); // true, shared branch`,
      },
      {
        title: "Manual deep copy",
        note: "The function calls itself for nested objects and arrays, so every branch is brand-new and nothing is shared.",
        code: `function deepCopy(value) {\n  if (value === null || typeof value !== "object") {\n    return value;\n  }\n  if (Array.isArray(value)) {\n    var copy = [];\n    for (var i = 0; i < value.length; i = i + 1) {\n      copy[copy.length] = deepCopy(value[i]);\n    }\n    return copy;\n  }\n  var copy = new Object();\n  var keys = Object.keys(value);\n  for (var i = 0; i < keys.length; i = i + 1) {\n    copy[keys[i]] = deepCopy(value[keys[i]]);\n  }\n  return copy;\n}\n\nvar original = { a: 1, b: { c: 2 } };\nvar clone = deepCopy(original);\nclone.b.c = 99;\nconsole.log(original.b.c); // 2, fully disconnected`,
      },
      {
        title: "Why JSON is not a deep copy",
        note: "JSON.stringify drops undefined and function values, stringifies Dates, and throws on circular references. The hand-rolled copy keeps every key and the function, but it is scoped to plain objects and arrays: a Date has no own enumerable keys to copy, so it comes back as an empty plain object, not a Date.",
        code: `function deepCopy(value) {
  if (value === null || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(value)) {
    var copy = [];
    for (var i = 0; i < value.length; i = i + 1) {
      copy[copy.length] = deepCopy(value[i]);
    }
    return copy;
  }
  var obj = new Object();
  var keys = Object.keys(value);
  for (var i = 0; i < keys.length; i = i + 1) {
    obj[keys[i]] = deepCopy(value[keys[i]]);
  }
  return obj;
}

var source = {
  when: new Date("2024-01-01"),
  note: undefined,
  run: function () {}
};

var jsonCopy = JSON.parse(JSON.stringify(source));
console.log(Object.keys(jsonCopy)); // ["when"], note and run silently dropped
console.log(jsonCopy.when); // "2024-01-01T00:00:00.000Z", a string, not a Date

var loop = new Object();
loop.self = loop;
try {
  JSON.stringify(loop);
} catch (err) {
  console.log(err.message); // circular structure error
}

var safe = deepCopy(source);
console.log(Object.keys(safe)); // ["when", "note", "run"], every key survives
console.log(typeof safe.run); // "function", the hand-rolled copy keeps it callable
console.log(safe.when); // {}, the Date did not survive: no own enumerable keys to copy`,
      },
    ],
    checklist: [
      "= with an object shares the shell, two names, one object",
      "Shallow copy copies the top-level shell only; nested objects stay shared",
      "Deep copy recurses into every nested object and array",
      "Object.keys lists own enumerable keys for manual copying",
      "Spread builds a shallow shell: reassigning a top-level key stays in the copy, mutating a nested branch is shared",
      "structuredClone is the built-in deep copy, know what it replaces",
      "JSON.parse(JSON.stringify()) drops keys and mangles types, not a deep copy",
    ],
    realTalk:
      "The shell analogy never fails. = is two labels on one shell. {...a} paints a new shell but stuffs the same branches inside. structuredClone builds a new shell and new branches. Once you see the shell, you stop confusing \"copy the variable\" with \"copy the thing.\".",
    quiz: [
      {
        q: "What does let b = a do when a is an object?",
        options: [
          "Copies the object completely",
          "Makes b point to the same object",
          "Copies only the top-level properties",
          "Throws an error",
        ],
        answer: 1,
        why: "Assignment copies the reference, not the object. Both names point to the same shell.",
        tests: "= shares the shell",
      },
      {
        q: "What does { ... a } copy?",
        options: [
          "The object and everything inside it",
          "Only the top-level shell; nested objects stay shared",
          "Nothing, it is a syntax error",
          "Only primitive properties",
        ],
        answer: 1,
        why: "Spread creates a new object and copies own enumerable properties. Nested objects are copied by reference, so they are still shared.",
        tests: "A shallow copy builds a new shell, same branches",
      },
      {
        q: "What does structuredClone(a) do that { ... a } does not?",
        options: [
          "It also copies nested objects and arrays recursively",
          "It is faster",
          "It copies prototype methods",
          "It copies only primitives",
        ],
        answer: 0,
        why: "structuredClone clones nested cloneable data, including plain objects, arrays and Dates. It throws on functions and does not preserve class prototypes.",
        tests: "A deep copy clones every branch",
      },
      {
        q: "What does JSON.parse(JSON.stringify(obj)) do to a Date property?",
        options: ["Keeps it a Date", "Turns it into an ISO string", "Drops the key", "Throws on any Date"],
        answer: 1,
        why: "JSON.stringify writes a Date as an ISO string, standard date-time text such as 2024-01-01T00:00:00.000Z. JSON.parse converts text back to values and sees only that string, so it never rebuilds a Date: the copy silently changes the type.",
        tests: "JSON.parse(JSON.stringify) is not a deep copy",
      },
      {
        q: "The manual shallow copy loops Object.keys(original). Which properties make it into the copy?",
        options: [
          "Own enumerable ones, non-enumerable and inherited are skipped",
          "Everything, including the prototype chain",
          "Only primitives",
          "Only functions",
        ],
        answer: 0,
        why: "Object.keys keeps own enumerable keys. A hand-built shallow copy therefore takes exactly what the lesson 6 listing takes, and nested values still go by reference.",
        tests: "Object.keys lists enumerable own properties only",
      },
      {
        q: "deepCopy returns valueToCopy as-is when it is null, and also when typeof valueToCopy is not \"object\". Why does null need its own check?",
        options: [
          "typeof null is \"object\", the famous bug would send null down the clone path",
          "null cannot be compared",
          "null is always an object",
          "null is cloned key by key like other objects",
        ],
        answer: 0,
        why: "Lesson 1's bug: typeof null answers \"object\", so the typeof test alone would not return null as-is and deepCopy(null) would try to clone it as an object. The separate null check catches it. Old bugs shape new code.",
        tests: "typeof reads the type: with one famous bug",
      },
    ],
  },
];

export const LESSON_MAP = (function () {
  var map = {};
  for (var i = 0; i < LESSONS.length; i += 1) {
    map[LESSONS[i].id] = LESSONS[i];
  }
  return map;
})();

export function getLesson(id) {
  return LESSON_MAP[Number(id)] || null;
}
