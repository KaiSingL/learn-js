// Seeded teaching-structure references for concept-graph.json v2.
//
// These are curated, not inferred by text search: mystery resolution and
// exercise practise cannot be derived reliably from headings alone, so a
// curated seed records them once and the graph file carries them
// from then on (merge remaps the concept ids when concepts move).
//
// Sources: mystery payoff positions after the 2027-01-01 lesson-order
// warning fixes (every payoff lands by Concept 3), sugar previews from each
// lesson's sugarPreview text/code, exercise practise from the exercise
// prompt, starter and checker. `usesNames` lists only the notable names a
// mystery spends before they are taught; it is not an exhaustive token
// list, so absence of a name here is not a claim the mystery is clean.
// The same goes for sugar `previews` and exercise `practises`: they record
// the notable concepts each step previews or practises, not every concept
// it touches, so a missing reference is not proof of no relationship.
//
// Concept ids are origin ids ("L{lesson}:{index}") at seed time.
//
// `nameSeeds` records names that are usable before their full teaching:
// seededAt is where the learner gets a working meaning (seedKind "seed")
// or only a named pointer ("named-only"), fullTeaching is the concept
// that teaches the name properly. Recorded uses before the seed warn,
// recorded uses on the seed are info, and a contentGap keeps the places
// where the content itself has not caught up visible as a warning.
// Seed-use counts count recorded uses (concept `uses` edges and mystery
// `usesNames`). The code-name audit in codeNames.js separately scans
// learner-facing code fields for catalogued built-in/API names, so an
// unrecorded spend in code is warned on even when no edge records it.

export var TEACHING_SEED = {
  "lessons": {
    "1": {
      "mystery": {
        "resolvedBy": [
          "L1:2"
        ],
        "usesNames": [
          {
            "name": "reference copy",
            "taughtBy": "L1:2"
          }
        ],
        "source": "explicit",
        "note": "Payoff at Concept 3: primitive copy, then reference copy."
      },
      "sugarPreview": {
        "previews": [
          "L1:1",
          "L1:2",
          "L1:4"
        ],
        "source": "explicit",
        "note": "let/const spelling, copy mechanism underneath."
      },
      "exercise": {
        "practises": [
          "L1:6",
          "L1:7"
        ],
        "source": "explicit",
        "note": "isFalsy: undefined/null and NaN self-check."
      }
    },
    "2": {
      "mystery": {
        "resolvedBy": [
          "L2:2"
        ],
        "usesNames": [
          {
            "name": "shared loop binding",
            "taughtBy": "L2:2"
          }
        ],
        "source": "explicit",
        "note": "Payoff at Concept 3. Stored callbacks avoid spending setTimeout before lesson 10."
      },
      "sugarPreview": {
        "previews": [
          "L2:2",
          "L2:4",
          "L2:6"
        ],
        "source": "explicit",
        "note": "const collection plus for (let i) per-callback binding."
      },
      "exercise": {
        "practises": [
          "L2:1",
          "L2:2",
          "L2:3"
        ],
        "source": "explicit",
        "note": "Fix the loop bug with closure plus IIFE capture."
      }
    },
    "3": {
      "mystery": {
        "resolvedBy": [
          "L3:1"
        ],
        "usesNames": [
          {
            "name": "arguments",
            "taughtBy": "L3:1"
          }
        ],
        "source": "explicit",
        "note": "Payoff at Concept 2."
      },
      "sugarPreview": {
        "previews": [
          "L3:1",
          "L3:7"
        ],
        "source": "explicit",
        "note": "Arrow, rest and defaults replace arguments handling."
      },
      "exercise": {
        "practises": [
          "L3:0",
          "L3:4",
          "L3:5"
        ],
        "source": "explicit",
        "note": "Tell a var binding from a property, then store counter state on the function object."
      }
    },
    "4": {
      "mystery": {
        "resolvedBy": [
          "L4:0"
        ],
        "usesNames": [
          {
            "name": "this (call site)",
            "taughtBy": "L4:0"
          }
        ],
        "source": "explicit",
        "note": "Audit: payoff at Concept 1."
      },
      "sugarPreview": {
        "previews": [
          "L4:0",
          "L4:5",
          "L4:6"
        ],
        "source": "explicit",
        "note": "Arrow callback keeps the method this; self capture is the manual form."
      },
      "exercise": {
        "practises": [
          "L3:1",
          "L4:2",
          "L4:3",
          "L4:4"
        ],
        "source": "explicit",
        "note": "myBind via apply and arguments, then borrow with call."
      }
    },
    "5": {
      "mystery": {
        "resolvedBy": [
          "L5:1"
        ],
        "usesNames": [
          {
            "name": "new",
            "taughtBy": "L5:0"
          },
          {
            "name": "prototype link",
            "taughtBy": "L5:1"
          }
        ],
        "source": "explicit",
        "note": "Audit: payoff at Concept 2."
      },
      "sugarPreview": {
        "previews": [
          "L5:0",
          "L5:1",
          "L5:2",
          "L5:5"
        ],
        "source": "explicit",
        "note": "class, extends and super spell the prototype links."
      },
      "exercise": {
        "practises": [
          "L5:0",
          "L5:1",
          "L5:2"
        ],
        "source": "explicit",
        "note": "Cat on the prototype, Student inherits via Object.create."
      }
    },
    "6": {
      "mystery": {
        "resolvedBy": [
          "L6:1",
          "L6:2"
        ],
        "usesNames": [
          {
            "name": "defineProperty flag defaults",
            "taughtBy": "L6:1"
          },
          {
            "name": "writable: false",
            "taughtBy": "L6:2"
          }
        ],
        "source": "explicit",
        "note": "Payoff at Concept 3; defaults land one concept earlier."
      },
      "sugarPreview": {
        "previews": [
          "L6:5",
          "L6:6"
        ],
        "source": "explicit",
        "note": "get/set syntax over accessor descriptors."
      },
      "exercise": {
        "practises": [
          "L6:0",
          "L6:1",
          "L6:3"
        ],
        "source": "explicit",
        "note": "enumerable: true so Object.keys sees age."
      }
    },
    "7": {
      "mystery": {
        "resolvedBy": [
          "L7:2"
        ],
        "usesNames": [
          {
            "name": "== coercion",
            "taughtBy": "L7:0"
          },
          {
            "name": "ToPrimitive ([] to \"\")",
            "taughtBy": "L7:1"
          }
        ],
        "source": "explicit",
        "note": "Payoff at Concept 3, where the full [] == ![] derivation is taught."
      },
      "sugarPreview": {
        "previews": [
          "L7:0",
          "L7:3",
          "L7:6"
        ],
        "source": "explicit",
        "note": "Template literals and === without conversion."
      },
      "exercise": {
        "practises": [
          "L7:0"
        ],
        "source": "explicit",
        "note": "classify strict versus loose equality."
      }
    },
    "8": {
      "mystery": {
        "resolvedBy": [
          "L8:2"
        ],
        "usesNames": [
          {
            "name": "spread copy",
            "taughtBy": "L8:2"
          },
          {
            "name": "reference copy",
            "taughtBy": "L1:2"
          }
        ],
        "source": "explicit",
        "note": "Payoff at Concept 3: manual copy, then spread spelling."
      },
      "sugarPreview": {
        "previews": [
          "L8:2",
          "L8:4",
          "L8:5",
          "L8:6",
          "L8:7",
          "L8:9",
          "L8:10",
          "L8:11"
        ],
        "source": "explicit",
        "note": "Spread, find, and the map/filter/reduce receiver spellings without hand loops."
      },
      "exercise": {
        "practises": [
          "L8:0",
          "L8:5",
          "L8:6",
          "L8:7"
        ],
        "source": "explicit",
        "note": "Implement map, filter and reduce from loops."
      }
    },
    "9": {
      "mystery": {
        "resolvedBy": [
          "L9:1"
        ],
        "usesNames": [
          {
            "name": "implicit global",
            "taughtBy": "L1:9"
          },
          {
            "name": "\"use strict\"",
            "taughtBy": "L9:1"
          }
        ],
        "source": "explicit",
        "note": "Audit: payoff at Concept 2."
      },
      "sugarPreview": {
        "previews": [
          "L9:1",
          "L9:4"
        ],
        "source": "explicit",
        "note": "Modules are strict automatically."
      },
      "exercise": {
        "practises": [
          "L9:0",
          "L9:1",
          "L9:2"
        ],
        "source": "explicit",
        "note": "safeSet assigns to a declared local; attemptUndeclaredAssignment shows the strict throw with no global created."
      }
    },
    "10": {
      "mystery": {
        "resolvedBy": [
          "L10:1"
        ],
        "usesNames": [
          {
            "name": "setTimeout queueing",
            "taughtBy": "L10:1"
          }
        ],
        "source": "explicit",
        "note": "Audit: payoff at Concept 2."
      },
      "sugarPreview": {
        "previews": [
          "L10:1",
          "L10:2",
          "L10:4"
        ],
        "source": "explicit",
        "note": "for (let i) with setTimeout, one binding per index."
      },
      "exercise": {
        "practises": [
          "L10:0",
          "L10:1",
          "L10:2",
          "L10:3"
        ],
        "source": "explicit",
        "note": "Predict order, then explain the shared loop binding."
      }
    },
    "11": {
      "mystery": {
        "resolvedBy": [
          "L11:1"
        ],
        "usesNames": [
          {
            "name": "throw",
            "taughtBy": "L11:0"
          },
          {
            "name": "catch receives the value",
            "taughtBy": "L11:1"
          }
        ],
        "source": "explicit",
        "note": "Audit: payoff at Concept 2."
      },
      "sugarPreview": {
        "previews": [
          "L11:1",
          "L11:4",
          "L11:5"
        ],
        "source": "explicit",
        "note": "Call, catch the specific error and branch on its type; class extends Error."
      },
      "exercise": {
        "practises": [
          "L11:0",
          "L11:1",
          "L11:3",
          "L11:4"
        ],
        "source": "explicit",
        "note": "DivideByZeroError thrown and caught."
      }
    },
    "12": {
      "mystery": {
        "resolvedBy": [
          "L12:2"
        ],
        "usesNames": [
          {
            "name": "Promise",
            "taughtBy": "L12:1"
          },
          {
            "name": "then reaction",
            "taughtBy": "L12:1"
          },
          {
            "name": "microtask queue",
            "taughtBy": "L12:2"
          }
        ],
        "source": "explicit",
        "note": "Payoff at Concept 3: state and registration, then microtask queueing."
      },
      "sugarPreview": {
        "previews": [
          "L12:1",
          "L12:3",
          "L12:4"
        ],
        "source": "explicit",
        "note": "then chains the next step, catch handles rejection."
      },
      "exercise": {
        "practises": [
          "L12:0",
          "L12:1",
          "L12:3",
          "L12:4",
          "L12:5"
        ],
        "source": "explicit",
        "note": "promisify plus then/catch chaining; async rewrite belongs to lesson 13."
      }
    },
    "13": {
      "mystery": {
        "resolvedBy": [
          "L13:1"
        ],
        "usesNames": [
          {
            "name": "async function",
            "taughtBy": "L13:0"
          },
          {
            "name": "await",
            "taughtBy": "L13:1"
          }
        ],
        "source": "explicit",
        "note": "Audit: payoff at Concept 2."
      },
      "sugarPreview": {
        "previews": [
          "L13:0",
          "L13:1",
          "L13:2"
        ],
        "source": "explicit",
        "note": "async/await sequencing over then chains."
      },
      "exercise": {
        "practises": [
          "L13:0",
          "L13:1",
          "L13:2",
          "L13:3"
        ],
        "source": "explicit",
        "note": "Rewrite the chain with awaits, rejection into catch."
      }
    },
    "14": {
      "mystery": {
        "resolvedBy": [
          "L14:2"
        ],
        "usesNames": [
          {
            "name": "function* factory",
            "taughtBy": "L14:2"
          },
          {
            "name": "yield",
            "taughtBy": "L14:2"
          }
        ],
        "source": "explicit",
        "note": "Audit: payoff at Concept 3."
      },
      "sugarPreview": {
        "previews": [
          "L14:2",
          "L14:3",
          "L14:10"
        ],
        "source": "explicit",
        "note": "Generator yields values, for...of consumes them."
      },
      "exercise": {
        "practises": [
          "L14:0",
          "L14:1"
        ],
        "source": "explicit",
        "note": "Manual iterator: next method plus closure state."
      }
    },
    "15": {
      "mystery": {
        "resolvedBy": [
          "L15:2"
        ],
        "usesNames": [
          {
            "name": "listener storage",
            "taughtBy": "L15:0"
          },
          {
            "name": "emit trigger",
            "taughtBy": "L15:1"
          },
          {
            "name": "off exact-reference removal",
            "taughtBy": "L15:2"
          }
        ],
        "source": "explicit",
        "note": "Mystery payoff is off exact-reference removal at Concept 3; once then automates that removal at Concepts 4 and 5."
      },
      "sugarPreview": {
        "previews": [
          "L15:0",
          "L15:3",
          "L15:5",
          "L15:6",
          "L15:7"
        ],
        "source": "explicit",
        "note": "Sugar first previews imported EventEmitter once usage, class spelling, rest/spread forwarding, and import/export module spelling."
      },
      "exercise": {
        "practises": [
          "L15:0",
          "L15:1",
          "L15:2",
          "L15:3",
          "L15:4"
        ],
        "source": "explicit",
        "note": "Extend EventEmitter with a self-removing once."
      }
    },
    "16": {
      "mystery": {
        "resolvedBy": [
          "L16:1"
        ],
        "usesNames": [
          {
            "name": "spread copy",
            "taughtBy": "L8:2"
          },
          {
            "name": "shallow copy",
            "taughtBy": "L16:1"
          }
        ],
        "source": "explicit",
        "note": "Audit: payoff at Concept 2."
      },
      "sugarPreview": {
        "previews": [
          "L16:1",
          "L16:3",
          "L16:5",
          "L16:6"
        ],
        "source": "explicit",
        "note": "Spread shallow copy, structuredClone deep copy."
      },
      "exercise": {
        "practises": [
          "L6:3",
          "L16:1",
          "L16:3"
        ],
        "source": "explicit",
        "note": "deepCopy with Object.keys over every branch."
      }
    }
  },
  "nameSeeds": [
      {
          "name": "===",
          "seededAt": "L1:1",
          "seedKind": "seed",
          "meaning": "No conversion: same primitive value (except NaN, which is not equal to itself), or the same object reference.",
          "fullTeaching": "L7:0",
          "source": "explicit",
          "note": "Lesson 1 Concept 2 seeds === and !== in plain words before either is spent; full equality rules land at L7:0."
      },
      {
          "name": "!==",
          "seededAt": "L1:1",
          "seedKind": "seed",
          "meaning": "Not equal, compared with no conversion: the negation of ===.",
          "fullTeaching": "L7:0",
          "source": "explicit",
          "note": "Lesson 1 Concept 2 seeds !== beside === before either is spent; full equality rules land at L7:0."
      },
      {
          "name": "==",
          "seededAt": "L7:mystery",
          "seedKind": "named-only",
          "meaning": "Named only, conversion-first: == converts operands before comparing. Not for use yet; full rules in Lesson 7 Concept 1.",
          "fullTeaching": "L7:0",
          "source": "explicit",
          "note": "No loose == use is recorded in lessons 1 to 6. It is first named in the lesson 7 intro and mystery ([] == ![]), as a pointer into Concept 1, not as a tool to use."
      },
      {
          "name": "strict mode (code comment)",
          "seededAt": "L1:9",
          "seedKind": "seed",
          "meaning": "Strict mode is the opt-in stricter rule set; in it, a bare function call gets this as undefined. Lesson 9 teaches it in full.",
          "fullTeaching": "L9:1",
          "source": "explicit",
          "note": "Lesson 1 bare-assignment concept names sloppy mode and seeds strict mode with the bare-call this consequence before lesson 4 spends it."
      },
      {
          "name": "Symbol",
          "seededAt": "L7:5",
          "seedKind": "seed",
          "meaning": "Symbol is the second property-key kind beside strings; lesson 14 uses Symbol.iterator as a key and teaches the protocol.",
          "fullTeaching": "L14:8",
          "source": "explicit",
          "note": "Lesson 7 property-keys concept seeds Symbol as a key kind and points at lesson 14; full teaching is the iterable protocol at L14:8 after the Batch C yield splits."
      },
      {
          "name": "array.length",
          "seededAt": "L1:2",
          "seedKind": "seed",
          "meaning": "An array has a built-in length property counting its elements; writing at index length appends. Lesson 8 builds arrays from that rule.",
          "fullTeaching": "L8:0",
          "source": "explicit",
          "note": "Lesson 1 reference-copy concept seeds array.length before lettersAlias[lettersAlias.length] spends it; full teaching is Lesson 8 Concept 1."
      },
      {
          "name": "String",
          "seededAt": "L1:exercise",
          "seedKind": "seed",
          "meaning": "String(value) turns a value into text for printing. Lesson 7 teaches conversion properly.",
          "fullTeaching": "L7:1",
          "source": "explicit",
          "note": "Lesson 1 exercise starter seeds String(value) in its header comment before the sample loop spends it; full teaching is the ToPrimitive concept."
      },
      {
          "name": "Array.isArray",
          "seededAt": "L1:exercise",
          "seedKind": "seed",
          "meaning": "Array.isArray(value) is the built-in yes/no test for an array, needed because typeof an array is object. Lesson 16 uses it to clone branches.",
          "fullTeaching": "L16:3",
          "source": "explicit",
          "note": "Lesson 1 typeof-classifier solution seeds Array.isArray in its note and code comment; full use lands in the deep-copy concept."
      },
      {
          "name": "enumerable",
          "seededAt": "L3:3",
          "seedKind": "seed",
          "meaning": "Enumerable is a property flag meaning the property is included when properties are listed or copied; assignment-created properties are enumerable, while a function's built-in length and name are non-enumerable. Lesson 6 teaches property flags in full.",
          "fullTeaching": "L6:3",
          "source": "explicit",
          "note": "Lesson 3 callability concept seeds enumerable before Object.assign spends it to show which function properties travel; Lesson 6 Concept 4 gives the full Object.keys rule."
      },
      {
          "name": "setTimeout",
          "seededAt": "L4:sugar",
          "seedKind": "seed",
          "meaning": "setTimeout(callback, 0) schedules callback to run later; it does not run it now. Lesson 10 teaches the timer queue.",
          "fullTeaching": "L10:1",
          "source": "explicit",
          "note": "Lesson 4 Sugar first seeds setTimeout as scheduling only, so the arrow-this preview is readable before Lesson 10."
      },
      {
          "name": "Object.keys",
          "seededAt": "L6:1",
          "seedKind": "seed",
          "meaning": "Object.keys(person) returns an array of the enumerable own property names.",
          "fullTeaching": "L6:3",
          "source": "explicit",
          "note": "Lesson 6 missing-flags concept seeds Object.keys before spending it to show invisibility; Concept 4 gives the full rule."
      },
      {
          "name": "Number",
          "seededAt": "L7:sugar",
          "seedKind": "seed",
          "meaning": "Number(text) explicitly converts text to a number.",
          "fullTeaching": "L7:2",
          "source": "explicit",
          "note": "Lesson 7 Sugar first seeds Number(text) in its preview text; the derivation concept records the conversion functions in full."
      },
      {
          "name": "error.message",
          "seededAt": "L11:sugar",
          "seedKind": "seed",
          "meaning": "An error object's message property carries the detail text.",
          "fullTeaching": "L11:3",
          "source": "explicit",
          "note": "Lesson 11 Sugar first seeds error.message before the preview reports it; Concept 1 spends err.message after throw."
      },
      {
          "name": "fetch",
          "seededAt": "L12:sugar",
          "seedKind": "seed",
          "meaning": "fetch(url) starts a request and returns a promise for the response.",
          "fullTeaching": "L12:1",
          "source": "explicit",
          "note": "Lesson 12 Sugar first seeds fetch as request-plus-promise; the promise state-machine concept names it again in full."
      },
      {
          "name": "method",
          "seededAt": "L3:2",
          "seedKind": "seed",
          "meaning": "A method is a function stored as a property of an object, normally called through that object; array methods are stored on one shared object every array looks to, named in lesson 8.",
          "fullTeaching": "L4:4",
          "source": "explicit",
          "note": "Lesson 3 array-like concept defines method before spending array methods; lesson 4 Sugar first and the borrowing concept then use it, with borrowing as the full application."
      },
      {
          "name": "try/catch",
          "seededAt": "L6:4",
          "seedKind": "seed",
          "meaning": "try { risky lines } catch (error) { recovery lines }: if a try line throws, the rest of the try block is skipped and catch runs with the thrown error bound to error; if nothing throws, catch is skipped. Lesson 11 teaches throw and catch in full.",
          "fullTeaching": "L11:1",
          "source": "explicit",
          "note": "Lesson 6 configurable concept seeds try/catch at its first spend, showing the redefinition refusal; lesson 9 spends it again before lesson 11 teaches it in full."
      },
      {
          "name": "error.name",
          "seededAt": "L6:4",
          "seedKind": "seed",
          "meaning": "error.name is a string naming the error type, such as TypeError or ReferenceError. Lesson 11 teaches custom errors and their name property in full.",
          "fullTeaching": "L11:3",
          "source": "explicit",
          "note": "Lesson 6 configurable concept seeds error.name beside try/catch before printing TypeError; lesson 9 prints ReferenceError the same way."
      },
      {
          "name": "callback",
          "seededAt": "L2:mystery",
          "seedKind": "seed",
          "meaning": "A callback is a stored function meant to be called later. Lesson 12 teaches the callback hand-off in full.",
          "fullTeaching": "L12:0",
          "source": "explicit",
          "note": "Lesson 2 mystery stem defines callback before spending it; Sugar first repeats the plain meaning. Full teaching is Lesson 12 Concept 1."
      },
      {
          "name": "arrow function",
          "seededAt": "L2:sugar",
          "seedKind": "seed",
          "meaning": "An arrow function is the short function spelling: () => scheduledIndex returns scheduledIndex. Lesson 3 maps it onto the function object.",
          "fullTeaching": "L3:7",
          "source": "explicit",
          "note": "Lesson 2 Sugar first glosses the arrow spelling before its code spends it; Lesson 3 sugar concept teaches arrow, rest and defaults."
      },
      {
          "name": "++",
          "seededAt": "L2:sugar",
          "seedKind": "seed",
          "meaning": "scheduledIndex++ adds 1, the short form of scheduledIndex = scheduledIndex + 1.",
          "fullTeaching": "L2:4",
          "source": "explicit",
          "note": "Lesson 2 Sugar first glosses ++ before its code spends it; the const and for (let i) sugar concept repeats i++ with the same gloss."
      },
      {
          "name": "export",
          "seededAt": "L9:sugar",
          "seedKind": "seed",
          "meaning": "export marks a name other module files can import, load and use. Lesson 15 builds import and export in full.",
          "fullTeaching": "L15:7",
          "source": "explicit",
          "note": "Lesson 9 Sugar first seeds export before its module code spends it; the import and export sugar concept in Lesson 15 is the full teaching."
      },
      {
          "name": "module specifier",
          "seededAt": "L15:sugar",
          "seedKind": "seed",
          "meaning": "The string after from is the module specifier, where the import loads from: node:events names Node's built-in events module, while ./counter.js names a nearby file.",
          "fullTeaching": "L15:7",
          "source": "explicit",
          "note": "Lesson 15 Sugar first seeds the specifier, including node:events, before its import code spends it; the import and export concept maps the spelling in full."
      }
  ]

};
