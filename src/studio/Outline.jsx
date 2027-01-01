import React, { useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, TriangleAlert } from "lucide-react";
import { STEP_TYPES, VERDICTS } from "./model.js";

// The whole teaching timeline per lesson, in learner order: Mystery, Sugar
// first, concepts with their Quick checks, Exercise, Rules, Final Check
// items, My note. Concept rows drag/reorder (that order is what the merge
// writes back); the other steps are fixed by the app structure and show
// their typed references and warnings in place.
export default function Outline(props) {
  const { lessons, order, items, verdictOf, selection, steps, warningsByNode, payoffs } = props;
  const [dragging, setDragging] = useState(null);
  const [over, setOver] = useState(null);
  const [openLesson, setOpenLesson] = useState(null);

  const conceptLabel = {};
  (steps || []).forEach(function (step) {
    if (step.type === "concept") conceptLabel[step.id] = "L" + step.lessonId + " C" + (step.conceptIndex + 1);
  });
  const payoffByLesson = {};
  (payoffs || []).forEach(function (p) { payoffByLesson[p.lessonId] = p; });

  // Seed vs full teaching, shown where each lands on the timeline.
  function seedSummary(step) {
    const bits = [];
    ((step.meta && step.meta.seeds) || []).forEach(function (seed) {
      bits.push((seed.seedKind === "named-only" ? "named-only " : "seed ") + seed.name);
    });
    ((step.meta && step.meta.fullTeaching) || []).forEach(function (seed) {
      bits.push("full " + seed.name);
    });
    return bits.join(" · ");
  }

  function refSummary(step) {
    const refs = step.refs || [];
    function targets(kind) {
      return refs
        .filter(function (r) { return r.kind === kind; })
        .map(function (r) { return r.to ? conceptLabel[r.to] || r.to : "nowhere"; })
        .join(", ");
    }
    if (!step.present) return "missing";
    if (step.type === "mystery") {
      const payoff = payoffByLesson[step.lessonId];
      if (!payoff || payoff.unresolved) return "unresolved";
      if (payoff.broken) return "resolver unknown";
      if (payoff.movedEarlier && !payoff.movedLater) return "resolved before mystery";
      if (payoff.moved) return "resolver moved out";
      return "resolves at Concept " + payoff.payoff;
    }
    if (step.type === "sugar") return refs.length ? "previews " + targets("previews") : "no previews recorded";
    if (step.type === "quick-check") return "tests " + targets("tests");
    if (step.type === "exercise") {
      const bits = [refs.length ? "practises " + targets("practises") : "no practise recorded"];
      bits.push(step.meta.hasChecker ? "checker" : "no checker");
      bits.push(step.meta.solutionCount + (step.meta.solutionCount === 1 ? " solution" : " solutions"));
      return bits.join(" · ");
    }
    if (step.type === "rules") {
      return step.meta.checklistCount + " checklist" + (step.meta.hasRealTalk ? " · Real talk" : "");
    }
    if (step.type === "quiz") return "tests " + targets("tests");
    if (step.type === "model") return "recalls " + step.meta.conceptCount + " concepts" + ((step.meta.noteTerms || []).length ? " · " + step.meta.noteTerms.length + " key terms" : " · no key terms");
    if (step.type === "concept" && refs.length) return "uses " + targets("uses");
    return "";
  }

  function onDragStart(e, lessonPos, index) {
    setDragging({ lessonPos: lessonPos, index: index });
    e.dataTransfer.effectAllowed = "move";
    try {
      e.dataTransfer.setData("text/plain", order[lessonPos][index]);
    } catch (err) {
      /* older browsers */
    }
  }

  function onDragOver(e, lessonPos, index) {
    if (!dragging) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (!over || over.lessonPos !== lessonPos || over.index !== index) setOver({ lessonPos: lessonPos, index: index });
  }

  function onDrop(e) {
    e.preventDefault();
    if (dragging && over) {
      const id = order[dragging.lessonPos][dragging.index];
      props.onMove(id, over.lessonPos, over.index);
    }
    setDragging(null);
    setOver(null);
  }

  function moveBy(lessonPos, index, delta) {
    props.onMove(order[lessonPos][index], lessonPos, index + delta);
  }

  function moveToLesson(lessonPos, index, targetLessonPos) {
    props.onMove(order[lessonPos][index], targetLessonPos, order[targetLessonPos].length);
  }

  return (
    <aside
      className="cs-scroll w-full lg:w-[330px] shrink-0 bg-cs-paper border-b lg:border-b-0 lg:border-r border-cs-line overflow-y-auto max-h-[34vh] lg:max-h-none p-2"
      onDragOver={function (e) { if (dragging) e.preventDefault(); }}
      onDrop={onDrop}
      aria-label="Teaching structure timeline"
    >
      <p className="text-[10px] font-bold uppercase tracking-wider text-cs-faint px-1.5 pb-1.5">
        Teaching timeline: drag concepts to reorder
      </p>
      {lessons.map(function (lesson, li) {
        const open = openLesson === null || openLesson === li;
        const lessonSteps = (steps || []).filter(function (s) { return s.lessonPos === li; });
        const payoff = payoffByLesson[lesson.id];
        const lessonProblems = lessonSteps.reduce(function (acc, s) {
          return acc.concat((warningsByNode && warningsByNode[s.id]) || []);
        }, []);
        const warnCount = lessonProblems.length;
        const errorCount = lessonProblems.filter(function (problem) { return problem.severity === "error"; }).length;
        return (
          <div key={lesson.id} className="mb-1.5">
            <button
              className="group w-full flex items-center gap-2 px-1.5 py-1.5 rounded-lg hover:bg-cs-chip-soft hover:text-cs-chip-ink text-left"
              onClick={function () { setOpenLesson(open ? -1 : li); }}
            >
              <span className="text-[10px] font-code font-bold text-cs-faint group-hover:text-cs-chip-faint w-7 shrink-0">L{lesson.id}</span>
              <span className="text-xs font-semibold truncate flex-1">{lesson.title}</span>
              {payoff && (
                <span
                  className={
                    "text-[9px] font-code shrink-0 " +
                    (payoff.unresolved || payoff.moved || payoff.late ? "text-amber-700 font-bold" : "text-cs-faint group-hover:text-cs-chip-faint")
                  }
                  title="Mystery payoff"
                >
                  {payoff.payoff === null ? "mystery ?" : "mystery C" + payoff.payoff}
                </span>
              )}
              {warnCount > 0 && (
                <span className={(errorCount ? "text-rose-700" : "text-amber-700") + " flex items-center gap-0.5 text-[9px] font-bold shrink-0"} title={errorCount + " error(s), " + (warnCount - errorCount) + " curriculum warning(s) in this lesson"}>
                  <TriangleAlert size={10} /> {warnCount}
                </span>
              )}
              <span className="text-cs-faint group-hover:text-cs-chip-faint">{open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}</span>
            </button>
            {open &&
              lessonSteps.map(function (step) {
                const warnings = (warningsByNode && warningsByNode[step.id]) || [];
                const seeds = seedSummary(step);
                const summary = [refSummary(step), seeds].filter(Boolean).join(" · ");
                if (step.type === "concept") {
                  const ci = step.conceptIndex;
                  const item = items[step.id];
                  const isSel = selection && selection.type === "node" && selection.id === step.id;
                  const isOver = over && over.lessonPos === li && over.index === ci;
                  return (
                    <div
                      key={step.id}
                      draggable
                      onDragStart={function (e) { onDragStart(e, li, ci); }}
                      onDragEnd={function () { setDragging(null); setOver(null); }}
                      onDragOver={function (e) { onDragOver(e, li, ci); }}
                      onPointerDown={function (e) { e.stopPropagation(); props.onSelect(step.id); }}
                      className={
                        "group flex items-center gap-1.5 pl-3 pr-1 py-1 rounded-md cursor-pointer text-[12px] " +
                        (isSel ? "bg-indigo-50 text-cs-chip-ink ring-1 ring-indigo-300" : "hover:bg-cs-chip-soft hover:text-cs-chip-ink") +
                        (isOver ? " border-t-2 border-indigo-500" : "")
                      }
                      title={warnings.length ? warnings.map(function (w) { return w.reason; }).join("\n") : item.heading + (seeds ? "\n" + seeds : "")}
                    >
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: VERDICTS[verdictOf(step.id)].color }} />
                      <span className={"text-[9px] font-code w-6 shrink-0 text-right " + (isSel ? "text-cs-chip-faint" : "text-cs-faint group-hover:text-cs-chip-faint")}>C{ci + 1}</span>
                      <span className="truncate flex-1">{item.heading}</span>
                      {summary && <span className={"text-[9px] shrink-0 max-w-[90px] truncate " + (isSel ? "text-cs-chip-faint" : "text-cs-faint group-hover:text-cs-chip-faint")}>{summary}</span>}
                      {warnings.length > 0 && <TriangleAlert size={10} className="text-amber-700 shrink-0" />}
                      <span className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                        <MiniBtn title="Move up" disabled={ci === 0} onClick={function () { moveBy(li, ci, -1); }}><ArrowUp size={9} /></MiniBtn>
                        <MiniBtn title="Move down" disabled={ci === order[li].length - 1} onClick={function () { moveBy(li, ci, 1); }}><ArrowDown size={9} /></MiniBtn>
                        <select
                          className="text-[9px] border border-cs-chip-line rounded bg-cs-chip px-0.5 py-0 text-cs-chip-muted w-11 h-4"
                          title="Move to lesson"
                          value=""
                          onPointerDown={function (e) { e.stopPropagation(); }}
                          onChange={function (e) {
                            if (e.target.value !== "") moveToLesson(li, ci, Number(e.target.value));
                          }}
                        >
                          <option value="">⇄</option>
                          {lessons.map(function (target, tl) {
                            return tl === li ? null : (
                              <option key={target.id} value={tl}>L{target.id}</option>
                            );
                          })}
                        </select>
                      </span>
                    </div>
                  );
                }
                const isStepSel = selection && selection.type === "step" && selection.id === step.id;
                const typeMeta = STEP_TYPES[step.type];
                return (
                  <button
                    key={step.id}
                    onClick={function () { props.onSelectStep(step.id); }}
                    className={
                      "group w-full flex items-baseline gap-1.5 py-0.5 pr-1 rounded-md text-left text-[11px] " +
                      (step.type === "quick-check" ? "pl-9 " : "pl-3 ") +
                      (isStepSel ? "bg-indigo-50 text-cs-chip-ink ring-1 ring-indigo-300" : "hover:bg-cs-chip-soft hover:text-cs-chip-ink") +
                      (step.present ? "" : " opacity-60")
                    }
                    title={warnings.length ? warnings.map(function (w) { return w.reason; }).join("\n") : step.title + (seeds ? "\n" + seeds : "")}
                  >
                    <span
                      className="text-[8.5px] font-bold uppercase tracking-wide shrink-0 w-[62px]"
                      style={{ color: typeMeta.color }}
                    >
                      {typeMeta.label}
                    </span>
                    <span className={"truncate flex-1 " + (isStepSel ? "text-cs-chip-muted" : "text-cs-muted group-hover:text-cs-chip-muted")}>
                      {step.type === "quiz" ? "Q" + (step.quizIndex + 1) + ": " + step.title : step.title}
                    </span>
                    {summary && <span className={"text-[9px] shrink-0 max-w-[118px] truncate " + (isStepSel ? "text-cs-chip-faint" : "text-cs-faint group-hover:text-cs-chip-faint")}>{summary}</span>}
                    {warnings.length > 0 && <TriangleAlert size={10} className="text-amber-700 shrink-0 self-center" />}
                  </button>
                );
              })}
          </div>
        );
      })}
    </aside>
  );
}

function MiniBtn(props) {
  return (
    <button
      title={props.title}
      disabled={props.disabled}
      onPointerDown={function (e) { e.stopPropagation(); }}
      onClick={props.onClick}
      className={
        "w-4 h-4 grid place-items-center rounded border text-[9px] leading-none " +
        (props.disabled ? "opacity-30 border-cs-chip-line text-cs-chip-faint" : "border-cs-chip-edge text-cs-chip-muted hover:bg-cs-chip-soft")
      }
    >
      {props.children}
    </button>
  );
}
