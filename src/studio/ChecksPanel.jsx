import React from "react";

// Discipline check over the whole teaching structure: concept verdicts,
// mystery payoff distance, teaching-step warnings (exercise practise,
// coverage, stale graph entries), then the original forward-reference,
// orphan-name, quiz-tag and cycle checks. Flat sections, one summary line,
// no nested stat boxes.
export default function ChecksPanel(props) {
  const { lessons, order, verdictOf, teaching, gate, onWarnClick } = props;
  const problems = teaching.problems || [];

  const totals = { unmarked: 0, ok: 0, consolidation: 0, heavy: 0, violation: 0 };
  lessons.forEach(function (_, li) {
    order[li].forEach(function (id) {
      totals[verdictOf(id)] += 1;
    });
  });
  const all = order.reduce(function (acc, ids) { return acc + ids.length; }, 0);

  function ofKinds(kinds) {
    return problems.filter(function (p) { return kinds.indexOf(p.kind) !== -1; });
  }
  const forward = ofKinds(["forward-ref", "use-before-seed"]);
  const orphan = ofKinds(["orphan-name"]);
  const quiz = ofKinds(["quiz-tag"]);
  const integrity = ofKinds(["broken-edge", "cycle", "stale-graph-entry"]);
  const seedWarnings = problems.filter(function (p) { return p.kind.indexOf("seed-") === 0; });
  const seedErrors = seedWarnings.filter(function (p) { return p.severity === "error"; });
  const errorCount = problems.filter(function (p) { return p.severity === "error"; }).length;
  const warningCount = problems.filter(function (p) { return p.severity === "warn"; }).length;
  const seedInfos = teaching.infos || [];
  const nameSeeds = teaching.nameSeeds || [];
  const codeNameWarnings = problems.filter(function (p) {
    return p.kind === "untaught-code-name" || p.kind === "code-name-before-teaching" || p.kind === "code-name-catalog-broken";
  });
  const codeNameInfos = seedInfos.filter(function (p) { return p.kind.indexOf("code-name-") === 0; });
  const recordedSeedInfos = seedInfos.filter(function (p) { return p.kind.indexOf("code-name-") !== 0; });
  const teachingWarnings = problems.filter(function (p) {
    return (
      ["forward-ref", "use-before-seed", "orphan-name", "quiz-tag", "broken-edge", "cycle", "stale-graph-entry", "untaught-code-name", "code-name-before-teaching", "code-name-catalog-broken"].indexOf(p.kind) === -1 &&
      p.kind.indexOf("seed-") !== 0
    );
  });
  const lateOrUnresolved = (teaching.payoffs || []).filter(function (p) {
    return p.late || p.unresolved || p.moved;
  }).length;

  return (
    <div className="text-sm">
      <h2 className="font-display text-xl font-bold">Discipline check</h2>
      <p className="text-[11px] text-cs-muted mt-0.5 leading-relaxed">
        {all} concepts · {(teaching.steps || []).length} teaching steps · {errorCount} error(s) · {warningCount} curriculum warning(s) · {recordedSeedInfos.length} recorded allowed seed use(s) · {codeNameWarnings.length} code-name warning(s)
        <br />
        <span style={{ color: "#059669" }}>{totals.ok} one-idea</span> ·{" "}
        <span style={{ color: "#0284c7" }}>{totals.consolidation} consolidation</span> ·{" "}
        <span style={{ color: "#d97706" }}>{totals.heavy} heavy</span> ·{" "}
        <span style={{ color: "#e11d48" }}>{totals.violation} 2+ ideas</span> · {totals.unmarked} unmarked
      </p>

      <Section title="Mystery payoff" count={lateOrUnresolved} tone={lateOrUnresolved ? "warn" : "good"}>
        <p className="text-[10px] text-cs-faint">Payoff should land by Concept 3. Reorder concepts and this updates.</p>
        <div className="flex flex-wrap gap-x-2.5 gap-y-1 mt-1">
          {(teaching.payoffs || []).map(function (p) {
            const bad = p.late || p.unresolved || p.moved;
            return (
              <button
                key={p.lessonId}
                onClick={function () { onWarnClick("L" + p.lessonId + ":mystery"); }}
                className={"text-[11px] font-code " + (bad ? "text-amber-700 font-bold" : "text-cs-muted")}
                title={p.unresolved ? "never fully resolved" : p.broken ? "resolver id matches no concept" : p.movedEarlier && !p.movedLater ? "resolved before the mystery is posed (resolver in an earlier lesson)" : p.moved ? "resolver moved out of the lesson" : "resolves at Concept " + p.payoff}
              >
                L{p.lessonId} {p.payoff === null ? "?" : "C" + p.payoff}
              </button>
            );
          })}
        </div>
      </Section>

      <Section
        title="Seeded names: seed vs full teaching"
        count={seedWarnings.length}
        tone={seedErrors.length ? "bad" : seedWarnings.length ? "warn" : "good"}
      >
        {nameSeeds.length === 0 && (
          <p className="text-[11px] text-cs-muted">No seeded names recorded. A recorded use before its full teaching reads as a forward reference.</p>
        )}
        {nameSeeds.map(function (seed) {
          return (
            <div key={seed.name} className="text-[11px] leading-snug text-cs-muted px-1 py-0.5">
              <span className="font-code font-bold text-cs-ink">{seed.name}</span>{" "}
              {seed.seedKind === "named-only" ? "named only" : "seed"} at {seed.seededAtLabel} → full teaching {seed.fullTeachingLabel}
              <br />
              <span className="text-cs-faint">
                {seed.meaning || "no meaning recorded"} · {seed.recordedSeedUses} recorded allowed seed use(s)
                {seed.recordedBeforeSeedUses ? " · " + seed.recordedBeforeSeedUses + " recorded use(s) before seed" : ""}
                {seed.status === "content-gap" ? " · content gap" : ""}
                {seed.status === "broken" ? " · broken seed record" : ""}
              </span>
            </div>
          );
        })}
        {nameSeeds.length > 0 && (
          <p className="text-[10px] text-cs-faint px-1">Seed counts above are recorded uses (concept edges and mystery usesNames). The code-name audit below separately scans learner-facing code fields for catalogued built-in/API names.</p>
        )}
        {seedWarnings.map(function (p, i) {
          return (
            <ProblemRow key={"seed-warn-" + i} onClick={p.nodeId ? function () { onWarnClick(p.nodeId); } : undefined}>
              <span className="font-mono text-[9px] text-cs-faint group-hover:text-cs-chip-faint">{p.kind}</span> {p.reason}
            </ProblemRow>
          );
        })}
        {recordedSeedInfos.map(function (info, i) {
          return (
            <ProblemRow key={"seed-info-" + i} onClick={info.nodeId ? function () { onWarnClick(info.nodeId); } : undefined}>
              <span className="font-mono text-[9px] text-cs-faint group-hover:text-cs-chip-faint">{info.kind}</span> {info.reason}
            </ProblemRow>
          );
        })}
      </Section>

      <Section title="Code names in lesson code" count={codeNameWarnings.length} tone={codeNameWarnings.some(function (p) { return p.severity === "error"; }) ? "bad" : codeNameWarnings.length ? "warn" : "good"}>
        <p className="text-[10px] text-cs-faint px-1">
          Scanned {(teaching.codeNames || {}).scannedFields || 0} code fields, {(teaching.codeNames || {}).scannedUses || 0} catalogued built-in/API uses. Warnings report the first spend per name and are included in the curriculum warning total above.
          Baseline: {((teaching.codeNames || {}).baseline || []).join(", ") || "none"}.
        </p>
        {codeNameWarnings.length === 0 && (
          <p className="text-[11px] text-cs-muted">Every catalogued built-in/API name in code is taught, seeded, or a recorded mystery/sugar preview before it is spent.</p>
        )}
        {codeNameWarnings.map(function (p, i) {
          return (
            <ProblemRow key={"code-name-" + i} onClick={p.nodeId ? function () { onWarnClick(p.nodeId); } : undefined}>
              <span className="font-mono text-[9px] text-cs-faint group-hover:text-cs-chip-faint">{p.kind}</span> {p.reason}
            </ProblemRow>
          );
        })}
        {codeNameInfos.map(function (info, i) {
          return (
            <ProblemRow key={"code-name-info-" + i} onClick={info.nodeId ? function () { onWarnClick(info.nodeId); } : undefined}>
              <span className="font-mono text-[9px] text-cs-faint group-hover:text-cs-chip-faint">{info.kind}</span> {info.reason}
            </ProblemRow>
          );
        })}
      </Section>

      <Section title="Teaching structure" count={teachingWarnings.length} tone={teachingWarnings.length ? "warn" : "good"}>
        {teachingWarnings.length === 0 && (
          <p className="text-[11px] text-cs-muted">Every lesson has its mystery, sugar, concepts, exercise, checker, solutions, rules, Final Check and model, and nothing practises the untaught.</p>
        )}
        {teachingWarnings.map(function (p, i) {
          return (
            <ProblemRow key={i} onClick={p.nodeId ? function () { onWarnClick(p.nodeId); } : undefined}>
              <span className="font-mono text-[9px] text-cs-faint group-hover:text-cs-chip-faint">{p.kind}</span> {p.reason}
            </ProblemRow>
          );
        })}
      </Section>

      <Section title="Step coverage" count={0} tone="neutral">
        <div className="space-y-0.5">
          {(teaching.coverage || []).map(function (c) {
            return (
              <div key={c.lessonId} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px]">
                <span className="font-mono text-cs-faint w-7 shrink-0">L{c.lessonId}</span>
                <Cover label="mystery" short="mys" ok={c.mystery} />
                <Cover label="sugar" ok={c.sugar} />
                <span
                  className={c.concepts === 0 ? "text-rose-700 font-bold" : "text-cs-muted"}
                  title={c.concepts === 0 ? "no concepts" : "concepts and inline quick checks"}
                >
                  {c.concepts}C/{c.quickChecks}QC{c.concepts === 0 ? " ✗" : ""}
                </span>
                <Cover label="exercise" short="ex" ok={c.exercise} />
                <Cover label="checker" short="chk" ok={c.checker} />
                <Cover label="solutions" short="sol" ok={c.solutions} />
                <Cover label="rules" ok={c.rules} />
                <span
                  className={c.quiz === 0 ? "text-rose-700 font-bold" : "text-cs-muted"}
                  title={c.quiz === 0 ? "Final Check missing: no quiz items" : "Final Check items"}
                >
                  {c.quiz}Q{c.quiz === 0 ? " ✗" : ""}
                </span>
                <Cover label="model" ok={c.model} />
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="Forward references" count={forward.length} tone={forward.length ? "warn" : "good"}>
        {forward.length === 0 && <p className="text-[11px] text-cs-muted">No recorded name use sits before its lesson or its seed. Clean as recorded.</p>}
        {forward.map(function (p, i) {
          return (
            <ProblemRow key={i} onClick={function () { onWarnClick(p.nodeId); }}>
              <span className="font-mono text-[10px] text-cs-faint group-hover:text-cs-chip-faint">{p.nodeId}</span> {p.reason}
            </ProblemRow>
          );
        })}
      </Section>

      <Section title="Orphan names: never taught" count={orphan.length} tone={orphan.length ? "warn" : "good"}>
        {orphan.length === 0 && <p className="text-[11px] text-cs-muted">Every recorded used name has a homeland.</p>}
        {orphan.map(function (p, i) {
          return (
            <ProblemRow key={i} onClick={function () { onWarnClick(p.nodeId); }}>
              <span className="font-mono text-[10px] text-cs-faint group-hover:text-cs-chip-faint">{p.nodeId}</span> {p.reason}
            </ProblemRow>
          );
        })}
      </Section>

      <Section title="Quiz tags" count={quiz.length} tone={quiz.length ? "bad" : "good"}>
        {quiz.length === 0 && <p className="text-[11px] text-cs-muted">Every tests: tag resolves to this-or-earlier lesson.</p>}
        {quiz.map(function (p, i) {
          return (
            <ProblemRow key={i} onClick={function () { onWarnClick(p.nodeId); }}>{p.reason}</ProblemRow>
          );
        })}
      </Section>

      {integrity.length > 0 && (
        <Section title="Graph integrity" count={integrity.length} tone={integrity.some(function (p) { return p.severity === "error"; }) ? "bad" : "warn"}>
          {integrity.map(function (p, i) {
            return <ProblemRow key={i}>{p.reason}</ProblemRow>;
          })}
        </Section>
      )}

      <Section title="Per-lesson concept shape" count={0} tone="neutral">
        <div className="space-y-1">
          {lessons.map(function (lesson, li) {
            const counts = { unmarked: 0, ok: 0, consolidation: 0, heavy: 0, violation: 0 };
            order[li].forEach(function (id) { counts[verdictOf(id)] += 1; });
            return (
              <div key={lesson.id} className="flex items-center gap-1.5 text-[11px]">
                <span className="font-mono text-cs-faint w-7 shrink-0">L{lesson.id}</span>
                <span className="flex-1 truncate text-cs-muted">{lesson.title}</span>
                <Count color="#059669" n={counts.ok} title="1 new idea" />
                <Count color="#0284c7" n={counts.consolidation} title="consolidation" />
                <Count color="#d97706" n={counts.heavy} title="heavy" />
                <Count color="#e11d48" n={counts.violation} title="2+ new" />
                <Count color="#94a3b8" n={counts.unmarked} title="unmarked" />
              </div>
            );
          })}
        </div>
      </Section>

      <div className="text-[10px] text-cs-faint leading-relaxed border-t border-cs-line pt-3 mt-4">
        <p>
          <b>Gate:</b>{" "}
          {gate.state === "ok"
            ? "serializer reproduces every concept block byte-for-byte, merge is trusted."
            : gate.state === "failed"
              ? "serializer gate FAILED, the merge CLI will refuse to write."
              : gate.state === "off"
                ? "raw source unavailable (build without dev server), the CLI still gates on merge."
                : "checking…"}
        </p>
        <p className="mt-1">
          Edits are not live: <b>Export merge file</b>, then{" "}
          <code className="font-code">npm run studio:merge concept-studio-export.json</code>, then refresh.
          Mystery resolution, sugar previews, exercise practise and seeded names (seed vs full teaching)
          are curated in concept-graph.json (teaching section); edit them there, the merge remaps their
          concept ids when concepts move. Broken seed/edge records are errors and block validate/merge;
          curriculum warnings do not.
        </p>
      </div>
    </div>
  );
}

function Cover(props) {
  return (
    <span
      className={props.ok ? "text-cs-muted" : "text-rose-700 font-bold"}
      title={props.label + (props.ok ? ": present" : ": missing")}
    >
      {props.short || props.label}
      {props.ok ? "" : " ✗"}
    </span>
  );
}

function Count(props) {
  return (
    <span className="w-4 text-right font-semibold" style={{ color: props.n ? props.color : "#cbd5e1" }} title={props.title}>
      {props.n}
    </span>
  );
}

function Section(props) {
  const countColor =
    props.tone === "bad" ? "text-rose-700" : props.tone === "warn" ? "text-amber-700" : "text-cs-faint";
  return (
    <div className="border-t border-cs-line pt-3 mt-4">
      <p className="text-[11px] font-bold flex items-center gap-2">
        {props.title}
        {props.count > 0 && <span className={"text-[10px] font-code " + countColor}>{props.count}</span>}
      </p>
      <div className="mt-1.5 space-y-1">{props.children}</div>
    </div>
  );
}

function ProblemRow(props) {
  if (!props.onClick) {
    return <p className="text-[11px] leading-snug text-cs-muted px-1 py-0.5">{props.children}</p>;
  }
  return (
    <button
      onClick={props.onClick}
      className="group block w-full text-left text-[11px] leading-snug text-cs-muted hover:text-indigo-700 hover:bg-cs-chip-soft rounded-md px-1 py-0.5"
    >
      {props.children}
    </button>
  );
}
