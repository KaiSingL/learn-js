// One concrete mystery per lesson. The learner predicts before the lesson
// explains the mechanism; the wrong prediction is useful data, not failure.
export const MYSTERIES = {
  1: {
    q: "What does console.log(first.name) print?",
    code: `var first = { name: "Ada" };\nvar second = first;\nsecond.name = "Grace";\nconsole.log(first.name);`,
    options: ["Grace, both names reach the same object", "Ada, assignment copied the object", "undefined, second replaced first", "It throws an error"],
    answer: 0,
    why: "Assignment copied the reference, not the object. Two names now reach one object, so writing through either name is visible through both.",
  },
  2: {
    q: "Three functions are stored in a loop, then called after it. A stored function meant to be called later like this is called a callback. What do the three callbacks print?",
    code: `var callbacks = [];\nfor (var i = 0; i < 3; i = i + 1) {\n  callbacks[callbacks.length] = function () { return i; };\n}\nconsole.log(callbacks[0](), callbacks[1](), callbacks[2]());`,
    options: ["0 1 2", "3 3 3", "2 2 2", "Nothing, the loop already ended"],
    answer: 1,
    why: "var creates one i for the whole loop. Every stored callback closes over that same binding, and by the time they are called it holds 3.",
  },
  3: {
    q: "show declares one parameter, the name first in its definition. The call passes three argument values. What happens to the extra values?",
    code: `function show(first) {\n  console.log(first, arguments.length);\n}\nshow("a", "b", "c");`,
    options: ["It throws, too many arguments", "a 1, extras are discarded", "a 3, arguments keeps everything that arrived", "undefined 3"],
    answer: 2,
    why: "A parameter is a declared name in the definition; an argument is a value passed in the call. JavaScript does not enforce the declared count: the parameter first receives the first argument \"a\", and the automatic arguments object still holds all three argument values.",
  },
  4: {
    q: "The function is copied into a plain variable, then called. What does console.log(checkThisUser()) print?",
    code: `var user = {\n  name: "Ada",\n  isThisUser: function () { return this === user; }\n};\nvar checkThisUser = user.isThisUser;\nconsole.log(checkThisUser());`,
    options: ["true, the function remembers user", "false, the plain call does not supply user as this", "undefined, the function lost its return value", "It throws because the function lost its owner"],
    answer: 1,
    why: "this is decided by the call site, not by where the function was defined or stored. checkThisUser() has no object before the dot, so that call does not supply user as this.",
  },
  5: {
    q: "bark was never written onto rex. Why can rex.bark() work?",
    code: `function Dog(name) { this.name = name; }\nDog.prototype.bark = function () { return this.name; };\nvar rex = new Dog("Rex");\nconsole.log(rex.bark());`,
    options: ["new copies every prototype method into rex", "Property lookup follows rex's prototype link and finds bark there", "Dog and rex are the same object", "bark is a built-in method of every object"],
    answer: 1,
    why: "rex owns name, not bark. Lookup misses on rex, follows the prototype link, and finds the one shared bark function.",
  },
  6: {
    q: "What does console.log(box.count) print?",
    code: `var box = {};\nObject.defineProperty(box, "count", { value: 1 });\nbox.count = 2;\nconsole.log(box.count);`,
    options: ["1, defineProperty defaults writable to false", "2, assignment always wins", "undefined, count was deleted", "It throws in every mode"],
    answer: 0,
    why: "defineProperty defaults every omitted flag to false. Without writable: true, the property cannot be reassigned.",
  },
  7: {
    q: "What does console.log([] == ![]) print?",
    code: `console.log([] == ![]);`,
    options: ["false, an array is truthy", "true, == converts both sides until they meet at 0", "It throws a TypeError", "undefined"],
    answer: 1,
    why: "![] is false. Then == converts [] to \"\" and on to 0, while false also becomes 0. The conversion chain, not the array itself, creates the equality.",
  },
  8: {
    q: "The array was spread into a new array, then copied[0].count is set to 2. What does console.log(original[0].count) print?",
    code: `var original = [{ count: 1 }];\nvar copied = [...original];\ncopied[0].count = 2;\nconsole.log(original[0].count);`,
    options: ["1, spread deep-copies every element", "2, the shell is new, but the object inside is shared", "undefined", "It throws because copied is a copy"],
    answer: 1,
    why: "Spread builds a new array shell and copies element references into it. The nested object is still one shared branch.",
  },
  9: {
    q: "The same assignment worked in sloppy mode. What changes under strict mode?",
    code: `"use strict";\nmissingName = 1;`,
    options: ["It creates a global more safely", "It throws a ReferenceError", "It declares missingName with var", "It silently does nothing"],
    answer: 1,
    why: "Strict mode closes the implicit-global path. Assignment to a name that exists nowhere becomes a loud ReferenceError.",
  },
  10: {
    q: "The timer delay is zero. Why does sync still print first?",
    code: `setTimeout(function () { console.log("timer"); }, 0);\nconsole.log("sync");`,
    options: ["sync, timer, the callback waits for the current stack to empty", "timer, sync, zero means immediate", "Only sync, zero cancels the timer", "The order is random"],
    answer: 0,
    why: "setTimeout registers the callback for later. The current synchronous code finishes first; only then can the queued callback run.",
  },
  11: {
    q: "Must a thrown value be an Error object for catch to receive it?",
    code: `try {\n  throw "not ready";\n} catch (reason) {\n  console.log(reason);\n}`,
    options: ["Yes, catch only accepts Error objects", "No, catch receives the exact thrown value", "reason becomes undefined", "The throw is ignored"],
    answer: 1,
    why: "throw can throw any value. Error objects carry name (a string naming the type), message (the detail text) and stack (text listing the call frames where the error was created, in engines that provide it), but catch itself simply receives whatever was thrown.",
  },
  12: {
    q: "resolve() has already run. Why does callback still print after sync?",
    code: `var savedResolve;\nvar promise = new Promise(function (resolve) {\n  savedResolve = resolve;\n});\npromise.then(function () { console.log("callback"); });\nsavedResolve("done");\nconsole.log("sync");`,
    options: ["callback, sync, resolve runs reactions immediately", "sync, callback, reactions are queued as microtasks", "Only sync, then was registered too early", "The order depends on the browser"],
    answer: 1,
    why: "Resolving settles the promise and queues its reactions. Queued callbacks still wait for the current synchronous stack to empty.",
  },
  13: {
    q: "await looks like a pause. What does the caller receive immediately?",
    code: `async function load() {\n  var value = await Promise.resolve("ready");\n  return value;\n}\nconsole.log(load());`,
    options: ["\"ready\", await makes it synchronous", "A pending promise, the rest is queued as a reaction", "undefined", "It throws because load is async"],
    answer: 1,
    why: "An async function returns a promise. At await, the remaining lines are stored as a reaction and the caller keeps running.",
  },
  14: {
    q: "The generator body contains a log. Why is start printed first?",
    code: `function* demo() {\n  console.log("body");\n  yield 1;\n}\nvar iterator = demo();\nconsole.log("start");\niterator.next();`,
    options: ["body, start, calling demo runs its body", "start, body, demo() only creates the iterator", "Only start, next cannot enter the body", "Only body"],
    answer: 1,
    why: "Calling a generator function creates the generator object without running the body. The first next() starts it and runs until yield.",
  },
  15: {
    q: "Two listeners are registered, then one is removed by reference. Who runs on emit?",
    code: `function firstListener() { console.log("first"); }\nfunction secondListener() { console.log("second"); }\nemitter.on("ready", firstListener);\nemitter.on("ready", secondListener);\nemitter.off("ready", firstListener);\nemitter.emit("ready");`,
    options: ["first, second, off only marks it for later", "second only, off removed the exact firstListener reference", "first only, off removes the newest listener", "Neither, off clears the whole event"],
    answer: 1,
    why: "on stores listener references in the ready list. off rebuilds that list without the exact firstListener reference, so emit calls only secondListener. once later automates this same removal.",
  },
  16: {
    q: "A shallow copy has a new outer object. Why does the nested value still change?",
    code: `var original = { branch: { count: 1 } };\nvar copied = { ...original };\ncopied.branch.count = 2;\nconsole.log(original.branch.count);`,
    options: ["1, spread copies nested objects too", "2, only the outer shell is new; branch is shared", "undefined", "It throws because branch is nested"],
    answer: 1,
    why: "Shallow copy duplicates the outer shell and copies property references. Both shells point at the same branch object.",
  },
};

export function getMystery(lessonId) {
  return MYSTERIES[lessonId] || null;
}
