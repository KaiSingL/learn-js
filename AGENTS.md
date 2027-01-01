# AGENTS.md — learn-js

Working rules for this repo, learned the hard way.

## Lesson content authoring

- One concept = one idea: heading states the idea, text is 1-3 sentences,
  code is a self-contained 4-12 line snippet that runs on its own.
- Every snippet carries a `purpose` line telling the student where to look
  before they read the code. Code comments announce output: `// -> result`.
- Teach the model, not syntax trivia. "= never declares" beats "a = 1 is bad".
- Terse must not mean unclear: a single-sentence concept must still be
  self-explanatory. No dangling referents ("a method that always walks" —
  name the methods: map/filter/reduce), no term from a later lesson without
  a named pointer ("Symbol, lesson 14"), and every term the heading promises
  must appear complete in the text (a "state machine" heading needs all
  three states named, not two). When a compressed phrase hides reasoning
  that took two facts to get ("by queue time"), expand the steps instead.
  (All four examples come from real concept rewrites in this repo.)
- Inline `check` questions go at the point of surprise. Quiz items are tagged
  `tests: "<concept heading>"`; the build fails if the tag does not resolve to
  this or an earlier lesson. Never test what was not taught.
- Order concepts so each only uses what earlier concepts taught. Reorder when
  it makes snippets self-contained (typeof moved before the globals concept).
- Use MemoryDiagram (value / reference / scope) when the model is spatial.
- Avoid em dashes in user-facing copy. Use a colon for labels and headings, and a comma or full stop in prose.

## Content must be true in the real runtime

- The sandbox default runner is a Worker: sloppy-mode eval, no `window`.
  Use `globalThis` for global access. Verify shipped snippets by running
  them in the real playground (Playwright: fill textarea → Run code →
  assert console) before committing.
- Never demonstrate what the sandbox cannot show (e.g. top-level var does
  not land on the global object inside the sandbox — defer such claims to
  the lesson that can prove them). Lesson 9's `window.z` bug is the
  cautionary example.

## Every name has a homeland

- Teaching flows strictly forward: a concept may use only (1) ordinary
  English, (2) names an earlier lesson taught, or (3) a name it teaches
  right now, backed by its own concept and code.
- If a concept needs a name the reader does not have yet, first give the
  reasoning in plain words ("one shared object every function looks to")
  and leave the real term out until its lesson arrives; that lesson then
  closes the loop by naming it backward ("the shared object lesson 4
  found call on is the prototype"). A forward pointer that spends its
  sentence promising an unused word is awkward — lesson 4's "the
  prototype, named in lesson 5" is the cautionary case. (Why the wait:
  for functions the word is genuinely premature — call lives on
  Function.prototype, while a function's own .prototype is the instances'
  object, a distinction that only makes sense in lesson 5.)
- When a lesson builds on an earlier chain, name the step it stands on in
  the first concept that uses it ("the functions-are-objects fact from
  lesson 3"). One clause of pointer is the unit; never re-teach an earlier
  lesson unless something is judged necessary.
- Trace the chain to the bottom: the terms inside a new concept's own
  explanation must resolve backward too. Every pointer ("Symbol, lesson
  14", "the rule the previous concept taught") must name a real concept or
  lesson that exists — vague toward a later lesson is a bug, not a hedge.

## Studio theming (src/studio)

- Color only via theme tokens, never raw palette classes. Two families,
  defined in studio.css and mapped in tailwind.config.js: the paper family
  (`cs-paper/cs-ink/cs-muted/cs-faint/cs-line`) flips with dark mode and is
  for anything on a panel, header, card or the canvas; the chip family
  (`cs-chip*`) stays light in both modes for floating controls and always
  travels with its own inks (`cs-chip-ink/cs-chip-muted/cs-chip-faint`).
  The bug this prevents: mode-independent surfaces paired with the
  mode-flipping ink — invisible text in dark mode, four separate incidents.
- Accent pairs (indigo/rose/amber/emerald/sky, e.g. X-50 bg + X-700 text)
  are self-consistent in both modes and stay literal. Verdict hues come
  from `VERDICTS[k].color` in model.js.
- tests/studio-theme.test.js fails on raw `slate-*`, `bg-white` or
  arbitrary `var(--)` classes in src/studio. Run it before committing; if
  it fails, pick the token pair for the surface, do not loosen the test.
- `studio.css` declares `color-scheme: light/dark` — never remove it, or
  native inputs/selects render white fields under the dark theme again.

## Studio teaching structure (graph v2)

- The studio timeline is the whole lesson, in learner order: Mystery,
  Sugar first, Concepts with inline Quick checks, Exercise, Rules, Final
  Check quiz items, My note. Do not regress it to concepts only.
- `concept-graph.json` v2 adds `teaching.lessons["{id}"]` with curated
  mystery `resolvedBy` and `usesNames`, sugar `previews`, and exercise
  `practises` concept ids, on top of the concept nodes/edges/layout.
  These cannot be inferred reliably from headings, so they are explicit
  data with a `source` field; structural references (quick check tests
  its concept, model recalls the lesson) are marked `inferred`. Never
  present an inferred reference as curated fact, and update the teaching
  refs in the same change that reorders concepts or rewrites a mystery
  or exercise. The merge CLI remaps the ids when concepts move; v1
  graphs and exports migrate in memory via `migrateGraph` with the seed
  in `src/studio/teachingSeed.js`. Migration preserves whatever graph it
  is given verbatim, but the shipped graph is not the original v1 file:
  its Symbol edge was intentionally corrected (L7:5 now points at
  L14:5, not L13:3, and the matching newName pointer says lesson 14)
  and extra equality `uses` edges were intentionally recorded, so
  shipped node/edge counts are not "v1 counts intact".
- Mystery payoff after Concept 3, an unresolved mystery, a mystery name
  taught after the payoff, and exercise practise of a later concept are
  warnings by design (they describe the current curriculum honestly),
  not errors to silence by deleting the reference.
- A name used before its full teaching needs a seed, recorded in
  `teaching.nameSeeds` (`{name, seededAt, seedKind, meaning,
  fullTeaching, source}`): `seededAt` is the concept (or step, e.g.
  `L7:mystery`) where the learner gets a working meaning (`seed`) or
  only a named pointer (`named-only`), `fullTeaching` is where it lands
  properly. Recorded use before the seed warns (`use-before-seed`),
  recorded use on the seed is info (`seed-use`), and a `contentGap`
  keeps places where the content has not caught up with the seed
  visible as a warning. Seed-use counts are recorded counts
  (concept edges and mystery `usesNames`, labelled
  `recordedSeedUses`/`recordedBeforeSeedUses` in the model, UI and
  CLI). Separately, the code-name audit (`src/studio/codeNames.js`)
  scans learner-facing code fields (mystery, sugarPreview, concept
  codeSugar/code, exercise starter/solutions, quiz code) for catalogued
  built-in/API names, including receiver-sensitive properties such as a
  declared function's `.length`, and warns (`untaught-code-name` /
  `code-name-before-teaching`) when the first spend has no recorded
  teaching or seed at or before that step. Mystery/sugar spends covered
  by recorded resolvers/previews are info. When code spends a new
  built-in, add it to the catalog and record its teaching in the graph
  in the same change; do not silence the warning by deleting the catalog
  entry. Example: `===` and `!==` seed at L1:1 ("no conversion: same primitive
  value, except NaN, which is not equal to itself, or same object
  reference"; "not equal with no conversion"), full teaching L7:0, with
  no content gap because the L1:1 text gives that meaning before any
  recorded use; `==` is named-only at the L7 mystery
  ("conversion-first") until L7:0. Do not silence an
  early use by backdating a seed the content does not actually give.
- Severity is the CLI contract: `error` problems (broken seed record,
  broken edge, seed/edge disagreement, quiz tag, unresolvable teaching
  reference) make `studio:validate` exit nonzero and make
  `studio:merge` refuse before writing; `warn` problems are curriculum
  discipline (forward refs, recorded use before a seed, content gaps,
  late payoff, untaught practise, a full teaching that merely moved)
  and block neither. Keep that split when adding checks: broken data
  is an error, honest curriculum state is a warning.

## Mechanical edits to structured data

- When transforming lessons.js or similar, remove one field at a time with
  independently verified patterns: assert match count AND max match size
  before writing. A combined lazy regex can span records and swallow whole
  lessons (this once deleted lessons 3, 8 and 13 — recovered from git).
