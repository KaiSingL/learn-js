import { useEffect, useRef, useState } from "react";
import { Prose } from "../lib/proseCode.jsx";
import CodeBlock from "./CodeBlock.jsx";
import Playground from "./Playground.jsx";
import { ProgressBar } from "./PageHeader.jsx";
import { ConceptStep } from "./Concepts.jsx";
import Icon from "./Icon.jsx";
import { MyModel, MysteryPrediction, scheduleWrongAnswer } from "./LearningLoop.jsx";
import Quiz from "./Quiz.jsx";

export default function LessonCard({
  lesson,
  expanded,
  onToggle,
  progress,
  onPlayground,
  onNavigate,
  isFirst,
  isLast,
  completedCount,
  totalCount,
}) {
  const [showSolutions, setShowSolutions] = useState(false);
  const bodyRef = useRef(null);
  const steps = [
    { id: "mystery", label: "Mystery" },
    { id: "sugar", label: "Sugar first" },
  ]
    .concat(
      lesson.concepts.map(function (concept, index) {
        return { id: "concept-" + index, label: "Concept " + (index + 1), conceptIndex: index };
      })
    )
    .concat([
      { id: "exercise", label: "Exercise" },
      { id: "rules", label: "Rules" },
      { id: "quiz", label: "Check" },
      { id: "model", label: "My model" },
    ]);
  const [stepIndex, setStepIndex] = useState(function () {
    if (typeof window === "undefined") return 0;
    try {
      const saved = JSON.parse(window.localStorage.getItem("learnjs.lesson-step.v1") || "{}");
      const value = Number(saved[String(lesson.id)]);
      return Number.isFinite(value) ? Math.min(Math.max(value, 0), steps.length - 1) : 0;
    } catch (err) {
      return 0;
    }
  });
  const step = steps[Math.min(stepIndex, steps.length - 1)];

  function goToStep(nextIndex) {
    const clamped = Math.min(Math.max(nextIndex, 0), steps.length - 1);
    setStepIndex(clamped);
    try {
      const saved = JSON.parse(window.localStorage.getItem("learnjs.lesson-step.v1") || "{}");
      saved[String(lesson.id)] = clamped;
      window.localStorage.setItem("learnjs.lesson-step.v1", JSON.stringify(saved));
    } catch (err) {}
    if (bodyRef.current) {
      bodyRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  useEffect(
    function () {
      if (!expanded) return undefined;
      function onKeyDown(event) {
        const tag = event.target && event.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        if (event.key === "ArrowRight") goToStep(stepIndex + 1);
        if (event.key === "ArrowLeft") goToStep(stepIndex - 1);
      }
      window.addEventListener("keydown", onKeyDown);
      return function () {
        window.removeEventListener("keydown", onKeyDown);
      };
    },
    // goToStep is intentionally read from the current render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [expanded, stepIndex, steps.length]
  );
  const done = progress.isDone(lesson.id);
  const firstLine = lesson.concepts
    ? lesson.concepts[0].heading
    : lesson.realCode.split("\n")[0];

  return (
    <article
      id={"lesson-" + lesson.id}
      data-reading-anchor
      className={
        "group flex h-full min-h-0 flex-col overflow-hidden border-y bg-card transition-colors sm:rounded-card sm:border " +
        (expanded ? "border-accent/30" : "border-line hover:border-line/80")
      }
    >
      <div className="flex w-full shrink-0 items-center justify-between gap-3 px-3 py-1.5 sm:px-5 sm:py-4 lg:px-6 lg:py-5">
        <div className="flex min-w-0 gap-3 sm:gap-4 lg:gap-5">
          <span
            className={
              "mono hidden h-fit shrink-0 sm:flex items-center rounded border px-2 py-1.5 text-[12px] font-bold leading-none " +
              (expanded
                ? "border-accent bg-accent text-black"
                : done
                  ? "border-good/30 bg-good/10 text-good"
                  : "border-line bg-card2 text-muted")
            }
          >
            {String(lesson.id).padStart(2, "0")}
          </span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-semibold sm:text-[15px] leading-[1.25] sm:text-[15px] lg:text-[16px]">
                {lesson.title}
              </span>
              <span className="mono hidden rounded-full border border-line bg-card2 px-2 py-0.5 md:inline-flex text-[9.5px] uppercase tracking-wide text-muted">
                {lesson.sugarReplaces}
              </span>
              {lesson.tier === 1 ? (
                <span className="mono hidden items-center gap-1 rounded-full border border-accent/30 sm:inline-flex bg-accent/10 px-2 py-0.5 text-[9.5px] uppercase tracking-wide text-accent">
                  tier 1 · hidden default
                </span>
              ) : null}
              {done ? (
                <span className="mono hidden items-center gap-1 rounded-full border border-good/30 sm:inline-flex bg-good/10 px-2 py-0.5 text-[9.5px] uppercase tracking-wide text-good">
                  <Icon name="check" size={10} />
                  complete
                </span>
              ) : null}
            </span>
            <span className="mt-1.5 hidden text-[12.5px] leading-[1.65] text-muted sm:block">
              <Prose text={lesson.goal} />
            </span>
          </span>
        </div>
        {totalCount ? (
          <div className="flex w-[92px] shrink-0 items-center gap-2 sm:w-[150px]" aria-label={"Lesson " + lesson.id + " of " + totalCount + ", " + completedCount + " completed"}>
            <ProgressBar value={completedCount} total={totalCount} label="Lessons completed" />
            <span className="mono shrink-0 text-[10px] text-muted">
              {completedCount}/{totalCount}
            </span>
          </div>
        ) : null}
      </div>

      {!expanded ? (
        <div className="px-5 pb-4 lg:px-6">
          <div className="mono overflow-hidden text-ellipsis whitespace-nowrap rounded-md border border-line bg-card2 px-3 py-2 text-[11.5px] text-muted">
            {firstLine}
          </div>
        </div>
      ) : (
        <div
          id={"lesson-body-" + lesson.id}
          className="anim-fade-in flex min-h-0 flex-1 flex-col border-t border-line bg-card"
        >
          <div className="flex min-h-0 min-w-0 flex-1 flex-col p-2 sm:p-5 lg:p-6">
            <div className="mb-2 shrink-0 sm:mb-4">
              <div className="mb-2 hidden items-center justify-between gap-3 sm:flex">
                <div className="mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Step {stepIndex + 1} of {steps.length} · {step.label}
                </div>
                <div className="mono hidden text-[10px] text-muted sm:block">← → to move</div>
              </div>
              <div className="flex gap-1" aria-label="Lesson steps">
                {steps.map(function (item, index) {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={item.label}
                      aria-label={"Go to " + item.label}
                      aria-current={index === stepIndex ? "step" : undefined}
                      onClick={function () { goToStep(index); }}
                      className={
                        "h-1.5 min-w-0 flex-1 rounded-full transition-colors " +
                        (index === stepIndex
                          ? "bg-accent"
                          : index < stepIndex
                            ? "bg-good/60"
                            : "bg-line hover:bg-muted/50")
                      }
                    />
                  );
                })}
              </div>
            </div>

            <div ref={bodyRef} className="scrollbar-auto-hide min-h-0 flex-1 scrollbar-auto-hide overflow-y-auto pr-1">
            {step.id === "mystery" ? <MysteryPrediction lesson={lesson} /> : null}

            {step.id === "sugar" ? (
              <div className="space-y-5">
                <div>
                  <div className="mono mb-2 text-[10px] uppercase tracking-[0.14em] text-muted">Goal</div>
                  <p className="text-[14px] leading-[1.85] text-paper/80">
                    <Prose text={lesson.intro} />
                  </p>
                </div>
                {lesson.sugarPreview ? (
                  <div>
                    <div className="mono mb-2 text-[10px] uppercase tracking-[0.14em] text-muted">
                      Sugar first: how you'll use it
                    </div>
                    <p className="mb-3 text-[14px] leading-[1.85] text-paper/80">
                      <Prose text={lesson.sugarPreview.text} />
                    </p>
                    <CodeBlock
                      label="Everyday spelling: preview only; the concepts take it apart one by one"
                      code={lesson.sugarPreview.code}
                      runnable={false}
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            {step.conceptIndex !== undefined ? (
              <ConceptStep
                concept={lesson.concepts[step.conceptIndex]}
                index={step.conceptIndex}
                total={lesson.concepts.length}
                lessonId={lesson.id}
                onPlayground={onPlayground}
              />
            ) : null}

            {step.id === "exercise" ? (
            <div
              id={"lesson-" + lesson.id + "-exercise"}
              data-reading-anchor
              className="bg-card p-1 sm:p-2"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  <span className="mono text-[11px] font-semibold uppercase tracking-[0.12em]">
                    Exercise
                  </span>
                </div>
                <button
                  type="button"
                  onClick={function () {
                    setShowSolutions(function (value) {
                      return !value;
                    });
                  }}
                  className="mono text-[10px] uppercase tracking-wide text-accent transition-opacity hover:opacity-80"
                  aria-expanded={showSolutions}
                >
                  {showSolutions ? "Hide solution" : "Show solution"}
                </button>
              </div>
              <p className="mono text-[12px] leading-[1.8] text-paper/80">{lesson.exercise}</p>
              <Playground
                embedded={true}
                initialCode={lesson.starter}
                initialLabel={"Lesson " + lesson.id + " exercise"}
                initialCheckLessonId={lesson.id}
                storageKey={"learnjs.exercise-code.v1." + lesson.id}
              />

              {showSolutions ? (
                <div className="mt-4 space-y-3 border-t border-line pt-4">
                  {lesson.solutions.map(function (solution, index) {
                    return (
                      <div key={solution.title}>
                        <div className="flex items-center gap-2">
                          <span className="mono text-[10px] uppercase tracking-wide text-accent">
                            Solution {index + 1}
                          </span>
                          <span className="text-[11.5px] font-medium text-paper/90">
                            {solution.title}
                          </span>
                        </div>
                        <p className="mt-1 text-[11.5px] leading-[1.75] text-muted">
                          <Prose text={solution.note} />
                        </p>
                        <CodeBlock
                          code={solution.code}
                          label={"lesson " + lesson.id + " · solution " + (index + 1)}
                          onPlayground={onPlayground}
                        />
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>

            ) : null}

            {step.id === "rules" ? (
              <div className="space-y-5">
            <div>
              <div className="mono mb-2 text-[10px] uppercase tracking-[0.14em] text-muted">
                Rules to remember
              </div>
              <div className="space-y-1.5">
                {lesson.checklist.map(function (item) {
                  return (
                    <div
                      key={item}
                      className="mono flex gap-2 text-[11px] leading-[1.7] text-muted"
                    >
                      <span className="text-good">✓</span>
                      <span>{item}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-panel bg-accent p-3 text-black">
              <div className="mono mb-1 text-[10px] font-bold uppercase tracking-wide opacity-60">
                Real talk
              </div>
              <p className="mono text-[11px] leading-[1.75]">{lesson.realTalk}</p>
            </div>

              </div>
            ) : null}

            {step.id === "quiz" ? (
            <Quiz
              items={lesson.quiz}
              id={"lesson-" + lesson.id + "-quiz"}
              label={"Lesson " + lesson.id + " check"}
              onAnswer={function (item, correct) {
                if (!correct) scheduleWrongAnswer(lesson.id, "lesson-" + lesson.id + "-quiz", item);
              }}
            />

            ) : null}

            {step.id === "model" ? (
              <div className="space-y-4">
            <MyModel lesson={lesson} />

            <button
              type="button"
              onClick={function () {
                progress.toggle(lesson.id);
              }}
              aria-pressed={done}
              className={
                "flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-[11px] font-medium transition-colors " +
                (done
                  ? "border-good/40 bg-good/10 text-good"
                  : "border-line bg-card2 text-muted hover:text-paper")
              }
            >
              <Icon name="check" size={13} />
              {done ? "Marked complete" : "Mark lesson complete"}
            </button>

              </div>
            ) : null}
            </div>

            <div className="mt-2 shrink-0 border-t border-line bg-card p-1 sm:mt-4 sm:p-2">
              <div className="mb-2 px-1">
                <div className="mb-1.5 hidden items-center justify-between gap-3 sm:flex">
                  <span className="mono truncate text-[10px] uppercase tracking-wide text-muted">
                    {step.label}
                  </span>
                  <span className="mono shrink-0 text-[10px] text-muted">
                    {stepIndex + 1}/{steps.length} ·{" "}
                    {stepIndex === steps.length - 1
                      ? "last step"
                      : steps.length - stepIndex - 1 + " steps left"}
                  </span>
                </div>
                <div
                  className="h-1.5 overflow-hidden rounded-full bg-line"
                  role="progressbar"
                  aria-label="Lesson progress"
                  aria-valuemin={1}
                  aria-valuemax={steps.length}
                  aria-valuenow={stepIndex + 1}
                >
                  <div
                    className="h-full rounded-full bg-accent transition-[width] duration-300"
                    style={{ width: ((stepIndex + 1) / steps.length) * 100 + "%" }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-[1fr_1fr] sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
              <button
                type="button"
                disabled={stepIndex === 0 && isFirst}
                onClick={function () {
                  if (stepIndex > 0) goToStep(stepIndex - 1);
                  else onNavigate("/lesson/" + (lesson.id - 1));
                }}
                className="mono flex h-9 min-w-0 items-center justify-center gap-1.5 truncate rounded-md sm:h-11 border border-line bg-card2 px-3 text-[10px] uppercase tracking-wide text-muted transition-colors hover:text-paper disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="arrowLeft" size={12} />
                {stepIndex > 0 ? "Back: " + steps[stepIndex - 1].label : "Prev lesson"}
              </button>
              <span className="mono hidden px-1 text-[10px] text-muted sm:block">
                {stepIndex + 1}/{steps.length}
              </span>
              <button
                type="button"
                disabled={stepIndex === steps.length - 1 && isLast}
                onClick={function () {
                  if (stepIndex < steps.length - 1) goToStep(stepIndex + 1);
                  else onNavigate("/lesson/" + (lesson.id + 1));
                }}
                className="btn btn-accent flex h-9 min-w-0 items-center justify-center gap-1.5 truncate px-3 text-[10px] sm:h-11 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {stepIndex < steps.length - 1 ? "Next: " + steps[stepIndex + 1].label : "Next lesson"}
                <Icon name="arrowRight" size={12} />
              </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
