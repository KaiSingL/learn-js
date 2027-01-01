# Learn JS, JavaScript Without the Magic

Learn JavaScript by reading only what the engine actually executes. No transpiled shortcuts, the course reverses the learning order: we start where Babel ends.

**Live site: https://kaisingl.github.io/learn-js/**

## The three-tier ruleset

- **Tier 0, primitives you must master**: `var`, `function`, `if`/`else`, `for(;;)`/`while`, `new`, `this`, `prototype`
- **Tier 1, allowed but explicit** (real ES5+ semantics, each with a hidden default you must know): `let`/`const` throw in the temporal dead zone, `Object.defineProperty` defaults every missing flag to `false`, `Object.create` links without running a constructor, `"use strict"` turns silent globals into loud errors, `arguments` is array-like and not an Array
- **Tier 2, banned sugar, shown only in translation**: arrow functions, template literals, `class`/`extends`, destructuring, spread, default parameters, `++`/`--`/`+=`, `?.`, `??`, `for...of`/`for...in`, `async`/`await`, `import`/`export`, `**`, black-box array methods

Rule #0: **If you cannot write it with `var` + `function` + `prototype`, you do not understand it yet.**

## What's in the app

| Section | What it does |
| --- | --- |
| **Rules** | The three-tier ruleset, with the hidden default each Tier 1 feature carries |
| **Lessons** | 16 lessons, each opening with a mystery prediction and the sugar you will use, then concept segments, one idea and one purpose-labelled runnable example each, an exercise with a starter and runnable solutions, a checklist, and a knowledge check. Completed lessons, quiz answers and reading position persist in localStorage |
| **Cheatsheet** | Sugar → real mapping, plus a table of hidden defaults that bite |
| **De-sugar Lab** | Paste modern sugar, get tier-tagged analysis and the Tier 0/1 equivalent |
| **Playground** | Runs your code in a sandboxed worker/iframe; Tier 2 sugar blocks Run, Tier 1 runs fine with notes |
| **Review queue** | Missed questions and your own lesson models return after 1, 3, 7, 14 and 30 days for recall before rereading |
| **Final project** | EventEmitter and a DOM helper built from primitives, then wired together |

## Curriculum (16 lessons)

1. Variables, Types & Reference vs Value
2. Scope, Hoisting & TDZ
3. Functions Are Objects + arguments
4. this, call, apply, bind
5. Objects & Prototype, The Real Class
6. Property Descriptors, defineProperty
7. Coercion & Equality
8. Arrays Without Magic
9. Global Pollution & Strict Mode
10. Event Loop, Stack, WebAPI, Queue
11. Errors & try/catch, Thrown Values, Caught
12. Promises & then, the reaction machine
13. Async & Await, the Spelling of the Chain
14. Generators & Iterators, Manual State Machines
15. Capstone, Build EventEmitter and Module from Primitives
16. Shallow Copy & Deep Copy, Same Shell vs New Shell

## Development

Requires [Bun](https://bun.sh):

```bash
bun install
bun run dev          # dev server on :5180
bun test             # unit tests, content shape, tier-aware linter, storage, router
bun scripts/verify-sandbox.js  # run every lesson snippet in the real sandbox
bun run build        # single-file bundle in dist/ (vite-plugin-singlefile)
bun scripts/e2e.js   # Playwright checks (needs: bunx playwright install chromium)
```

### Concept Studio (dev tool)

The studio models the whole teaching structure, not only concepts: per
lesson, in learner order, Mystery, Sugar first, each Concept with its
inline Quick check, the Exercise (solutions and answer checker as
metadata), Rules (checklist plus Real talk), Final Check quiz items, and
My note. Typed references connect them: mystery `resolvedBy` concepts,
sugar `previews`, concept `uses` edges, quick-check and quiz `tests`,
exercise `practises`, My note `recalls`. Checks report mystery payoff
distance (warn after Concept 3, or unresolved), names a mystery spends
before its payoff, exercise practise of untaught concepts, missing step
coverage, plus the original forward-reference, orphan-name, cycle and
quiz-tag checks. Reordering concepts in the timeline updates all of it.

Names that must be usable before their full teaching carry a seed in
`teaching.nameSeeds`: `seededAt` (a concept, or a step like
`L7:mystery`) is where the learner gets a working meaning (`seedKind:
"seed"`) or only a named pointer (`"named-only"`), and `fullTeaching`
is the concept that teaches the name properly. Recorded use before the
seed warns, recorded use on the seed is reported as info, and a
`contentGap` keeps early uses the content has not caught up with
visible. Seed-use counts are recorded counts (concept edges and
mystery `usesNames`). A separate code-name audit scans learner-facing
code fields for catalogued built-in/API names, including
receiver-sensitive properties such as a declared function's `.length`,
and warns when code spends one before any recorded teaching or seed;
recorded mystery/sugar previews are info, not warnings. `===` and `!==` seed at Lesson 1 Concept 2 (no conversion:
same primitive value, except NaN, which is not equal to itself, or the
same object reference) and land at Lesson 7 Concept 1; `==` is
named-only, conversion-first, from the Lesson 7 mystery until the same
concept. Strict mode and Symbol carry the same seed treatment.
Severity `error` problems (broken seed/edge or other unresolvable
reference, quiz tags) fail `studio:validate` and refuse
`studio:merge`; curriculum warnings (forward refs, recorded use
before a seed, content gaps, late payoff) block neither.

```bash
bun run dev               # studio page is served alongside the app in dev
bun run studio:validate   # round-trip/quiz/error gates; curriculum warnings reported, not blocking
bun run studio:build      # portable single-file studio in dist-studio/
# In the studio: Export merge file, then:
bun run studio:merge concept-studio-export.json [--dry-run]
```

`concept-graph.json` is v2: concept nodes (`newNames`), overrides,
recorded `uses` edges and layout, plus a `teaching` section holding
the curated mystery resolution, sugar previews and exercise practise
per lesson and the seeded names (seed vs full teaching), seeded in
`src/studio/teachingSeed.js`, sources and limits noted there.
Migration preserves whatever graph it is given, but the shipped graph
intentionally corrects the old Symbol edge (now L14:5, not L13:3) and
records extra equality uses, so its counts are not the original v1
counts. v1 graph files and v1 exports still load and migrate in
memory; a merge writes v2 back and remaps teaching reference ids when
concepts move.

## Deployment

Every push to `master` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): the test suite gates the build, and `dist/` is published to GitHub Pages at **https://kaisingl.github.io/learn-js/**.
