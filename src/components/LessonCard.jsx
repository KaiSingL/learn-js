import { useCallback, useEffect, useRef, useState } from "react";
import { Prose } from "../lib/proseCode.jsx";
import CodeBlock from "./CodeBlock.jsx";
import Playground from "./Playground.jsx";
import { ConceptStep } from "./Concepts.jsx";
import Icon from "./Icon.jsx";
import { MyModel, MysteryPrediction, scheduleWrongAnswer } from "./LearningLoop.jsx";
import Quiz from "./Quiz.jsx";
import { isModalOpen } from "../lib/modalOwnership.js";
import { groupRules } from "../lib/rulesGrouping.js";

// Split the exercise brief into task, constraints and a done-when line.
// Explicit data fields win when present; otherwise sentences are grouped
// generically: first sentence is the task, restriction sentences become
// constraints, the rest stays with the task.
function parseExercise(lesson) {
  if (lesson.exerciseTask || lesson.exerciseConstraints || lesson.exerciseDoneWhen || lesson.exerciseDone) {
    return {
      task: lesson.exerciseTask || lesson.exercise,
      constraints: Array.isArray(lesson.exerciseConstraints)
        ? lesson.exerciseConstraints
        : lesson.exerciseConstraints
          ? [lesson.exerciseConstraints]
          : [],
      done: Array.isArray(lesson.exerciseDoneWhen)
        ? lesson.exerciseDoneWhen.join(" ")
        : lesson.exerciseDoneWhen ||
          lesson.exerciseDone ||
        "Your code runs clean and Check answer passes every hidden test.",
    };
  }
  const sentences = String(lesson.exercise || "")
    .split(/(?<=[.!?])\s+(?=[A-Z(])/)
    .map(function (sentence) {
      return sentence.trim();
    })
    .filter(Boolean);
  const restriction =
    /^(do not|don't|only|must|never|avoid)\b|\buse only\b|\bonly (var|function|===|==)\b/i;
  const taskParts = [];
  const constraints = [];
  sentences.forEach(function (sentence, index) {
    if (index > 0 && restriction.test(sentence)) constraints.push(sentence);
    else taskParts.push(sentence);
  });
  return {
    task: taskParts.join(" "),
    constraints,
    done: "Your code runs clean and Check answer passes every hidden test.",
  };
}

export default function LessonCard({
  lesson,
  expanded,
  progress,
  onPlayground,
  onNavigate,
  isFirst,
  isLast,
  completedCount,
  totalCount,
}) {
  const [showSolutions, setShowSolutions] = useState(false);
  // Whether the visible step currently carries its own accent primary
  // action, reported by the step itself (Check answer, Next question,
  // Save my note) as that state changes.
  const [stepHasPrimary, setStepHasPrimary] = useState(false);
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
      { id: "quiz", label: "Final check" },
      { id: "model", label: "My note" },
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
  const stepIdRef = useRef(step.id);
  stepIdRef.current = step.id;
  // Step-scoped primary reporting: a step being unmounted reports
  // false from its effect cleanup, which must not overwrite the
  // incoming step's report when both land in the same commit.
  const reportPrimary = useCallback(function (stepId, value) {
    if (stepIdRef.current === stepId) setStepHasPrimary(value);
  }, []);
  const exercisePrimary = useCallback(
    function (value) { reportPrimary("exercise", value); },
    [reportPrimary]
  );
  const quizPrimary = useCallback(
    function (value) { reportPrimary("quiz", value); },
    [reportPrimary]
  );
  const modelPrimary = useCallback(
    function (value) { reportPrimary("model", value); },
    [reportPrimary]
  );
  // Full lesson header only on the first step; after that it collapses to
  // one line so the step content owns the viewport.
  const collapsedHeader = expanded && stepIndex > 0;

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
        if (isModalOpen()) return;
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
  const exerciseBrief = parseExercise(lesson);
  const ruleGroups = groupRules(lesson.checklist);
  // One accent primary per screen: while the step carries its own
  // accent primary the bottom Next demotes to a quiet bordered
  // button; the moment it does not (quiz question unanswered, note
  // saved, exercise code blocked) the bottom Next is the accent
  // primary again. Its label still names the destination either way.

  return (
    <article
      id={"lesson-" + lesson.id}
      data-reading-anchor
      className={
        "group flex h-full min-h-0 flex-col overflow-hidden border-y bg-card transition-colors sm:rounded-card sm:border " +
        (expanded ? "border-line" : "border-line hover:border-line/80")
      }
    >
      <div
        className={
          "flex w-full shrink-0 items-start justify-between gap-3 px-4 sm:px-6 lg:px-8 " +
          (collapsedHeader ? "py-2.5" : "py-4 sm:py-5")
        }
      >
        <div className="flex min-w-0 gap-3 sm:gap-4">
          <span
            className={
              "mono hidden h-fit shrink-0 items-center rounded border px-2 py-1.5 text-[12px] font-bold leading-none sm:flex " +
              (done
                ? "border-good/40 text-good"
                : "border-line bg-card2 text-muted")
            }
          >
            {String(lesson.id).padStart(2, "0")}
          </span>
          <span className="min-w-0">
            {!collapsedHeader ? (
              <span className="eyebrow mb-1.5 block">
                Lesson {lesson.id}
                {lesson.sugarReplaces ? " · Sugar: " + lesson.sugarReplaces : ""}
                {done ? " · Complete" : ""}
              </span>
            ) : null}
            <span
              className={
                "block font-semibold leading-[1.25] tracking-[-0.01em] text-paper " +
                (collapsedHeader
                  ? "truncate text-[15px]"
                  : "text-[21px] sm:text-[26px]")
              }
            >
              {lesson.title}
            </span>
            {!collapsedHeader ? (
              <span className="lesson-prose-sm mt-2 block text-muted">
                <Prose text={lesson.goal} />
              </span>
            ) : null}
          </span>
        </div>
        {totalCount ? (
          <span className="sr-only">
            Lesson {lesson.id} of {totalCount}, {completedCount} completed
          </span>
        ) : null}
      </div>

      {!expanded ? (
        <div className="px-4 pb-4 sm:px-6 lg:px-8">
          <div className="mono overflow-hidden text-ellipsis whitespace-nowrap rounded-md border border-line bg-card2 px-3 py-2 text-[11.5px] text-muted">
            {firstLine}
          </div>
        </div>
      ) : (
        <div
          id={"lesson-body-" + lesson.id}
          className="anim-fade-in flex min-h-0 flex-1 flex-col border-t border-line bg-card"
        >
          <div className="flex min-h-0 min-w-0 flex-1 flex-col px-4 sm:px-6 lg:px-8">
            <div className="shrink-0 pt-3 sm:pt-4">
              <div className="mb-1 flex items-center justify-between gap-3">
                <div className="mono text-[11px] uppercase tracking-[0.14em] text-muted">
                  Step {stepIndex + 1} of {steps.length} · {step.label}
                </div>
                <div className="mono hidden text-[11px] text-muted sm:block">← → to move</div>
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
                      onClick={function () {
                        goToStep(index);
                      }}
                      className="flex h-6 min-w-0 flex-1 items-center"
                    >
                      <span
                        className={
                          "block h-1.5 w-full rounded-full transition-colors " +
                          (index === stepIndex
                            ? "bg-accent"
                            : index < stepIndex
                              ? "bg-paper/50"
                              : "bg-line")
                        }
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              ref={bodyRef}
              className="scrollbar-auto-hide min-h-0 flex-1 overflow-y-auto pb-6 pt-2"
            >
              {step.id === "mystery" ? <MysteryPrediction lesson={lesson} /> : null}

              {step.id === "sugar" ? (
                <div>
                  <div className="eyebrow mb-3">Sugar first</div>
                  <h3 className="max-w-[36ch] text-[20px] font-semibold leading-[1.35] text-paper sm:text-[22px]">
                    How you will use it
                  </h3>
                  <p className="lesson-prose mt-3">
                    <Prose text={lesson.intro} />
                  </p>
                  {lesson.sugarPreview ? (
                    <div className="mt-6">
                      <p className="lesson-prose">
                        <Prose text={lesson.sugarPreview.text} />
                      </p>
                      <div className="mt-4">
                        <CodeBlock
                          kindLabel="Sugar"
                          code={lesson.sugarPreview.code}
                          runnable={false}
                          minimal
                        />
                      </div>
                      <p className="lesson-prose-sm mt-3 text-muted">
                        Preview only. The concepts take this spelling apart one by one.
                      </p>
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
                <div id={"lesson-" + lesson.id + "-exercise"} data-reading-anchor>
                  <div className="eyebrow mb-3">Exercise</div>
                  <h3 className="lesson-prose text-[17px] font-semibold leading-[1.5] text-paper">
                    <Prose text={exerciseBrief.task} />
                  </h3>
                  {exerciseBrief.constraints.length > 0 ? (
                    <div className="mt-4">
                      <div className="eyebrow mb-2">Constraints</div>
                      <ul className="max-w-[65ch] space-y-1.5">
                        {exerciseBrief.constraints.map(function (constraint) {
                          return (
                            <li
                              key={constraint}
                              className="flex gap-2.5 text-[14px] leading-[1.7] text-paper/85"
                            >
                              <span aria-hidden="true" className="text-muted">
                                –
                              </span>
                              <span>
                                <Prose text={constraint} />
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : null}
                  <p className="lesson-prose-sm mt-4 text-muted">
                    <span className="font-semibold text-paper">Done when:</span>{" "}
                    {exerciseBrief.done}
                  </p>

                  <Playground
                    embedded={true}
                    onPrimaryChange={exercisePrimary}
                    initialCode={lesson.starter}
                    initialLabel={"Lesson " + lesson.id + " exercise"}
                    initialCheckLessonId={lesson.id}
                    storageKey={"learnjs.exercise-code.v1." + lesson.id}
                  />

                  <div className="mt-6 border-t border-line pt-4">
                    <button
                      type="button"
                      onClick={function () {
                        setShowSolutions(function (value) {
                          return !value;
                        });
                      }}
                      className="text-[13px] font-medium text-muted underline decoration-line underline-offset-4 transition-colors hover:text-paper"
                      aria-expanded={showSolutions}
                    >
                      {showSolutions ? "Hide solution" : "Show solution"}
                    </button>
                    {showSolutions ? (
                      <div className="mt-5 space-y-8">
                        {lesson.solutions.map(function (solution, index) {
                          return (
                            <div key={solution.title}>
                              <div className="eyebrow mb-1.5">Solution {index + 1}</div>
                              <h4 className="text-[16px] font-semibold leading-[1.4] text-paper">
                                {solution.title}
                              </h4>
                              <p className="lesson-prose-sm mt-2">
                                <Prose text={solution.note} />
                              </p>
                              <div className="mt-3">
                                <CodeBlock
                                  code={solution.code}
                                  kindLabel="Example"
                                  onPlayground={onPlayground}
                                  minimal
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {step.id === "rules" ? (
                <div>
                  <div className="eyebrow mb-3">Rules</div>
                  <h3 className="max-w-[36ch] text-[20px] font-semibold leading-[1.35] text-paper sm:text-[22px]">
                    Rules to remember
                  </h3>
                  {ruleGroups.map(function (group) {
                    return (
                      <div key={group.label} className="mt-6">
                        <div className="eyebrow mb-2.5">{group.label}</div>
                        <ul className="max-w-[65ch] space-y-2">
                          {group.items.map(function (item) {
                            return (
                              <li
                                key={item}
                                className="flex gap-2.5 text-[15px] leading-[1.7] text-paper/85"
                              >
                                <Icon
                                  name="check"
                                  size={14}
                                  className="mt-1.5 shrink-0 text-muted"
                                />
                                <span>
                                  <Prose text={item} />
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}

                  <div className="left-rule mt-8">
                    <div className="eyebrow mb-1.5">Real talk</div>
                    <p className="lesson-prose-sm">
                      <Prose text={lesson.realTalk} />
                    </p>
                  </div>
                </div>
              ) : null}

              {step.id === "quiz" ? (
                <Quiz
                  items={lesson.quiz}
                  id={"lesson-" + lesson.id + "-quiz"}
                  label="Final check"
                  oneAtATime={true}
                  onPrimaryChange={quizPrimary}
                  onAnswer={function (item, correct) {
                    if (!correct)
                      scheduleWrongAnswer(lesson.id, "lesson-" + lesson.id + "-quiz", item);
                  }}
                />
              ) : null}

              {step.id === "model" ? (
                <div>
                  <MyModel lesson={lesson} onPrimaryChange={modelPrimary} />
                  <div className="mt-8 border-t border-line pt-5">
                    <button
                      type="button"
                      onClick={function () {
                        progress.toggle(lesson.id);
                      }}
                      aria-pressed={done}
                      className={
                        "inline-flex h-10 items-center justify-center gap-2 rounded-md border px-5 text-[13px] font-medium transition-colors " +
                        (done
                          ? "border-good/50 text-good"
                          : "border-line text-muted hover:text-paper")
                      }
                    >
                      <Icon name="check" size={13} />
                      {done ? "Marked complete" : "Mark lesson complete"}
                    </button>
                    <p className="lesson-prose-sm mt-3 text-muted">
                      {done
                        ? "Lesson marked complete. Next lesson is below when you are ready."
                        : "Mark it complete once your note says the machine back to you."}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>

            <div
              className="shrink-0 border-t border-line bg-card px-0 pt-3"
              style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))" }}
            >
              <div className="grid grid-cols-2 items-center gap-2">
                <button
                  type="button"
                  disabled={stepIndex === 0 && isFirst}
                  onClick={function () {
                    if (stepIndex > 0) goToStep(stepIndex - 1);
                    else onNavigate("/lesson/" + (lesson.id - 1));
                  }}
                  className="flex h-11 min-w-0 items-center justify-center gap-1.5 truncate rounded-md border border-line px-3 text-[13px] font-medium text-muted transition-colors hover:text-paper disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Icon name="arrowLeft" size={13} />
                  <span className="truncate">
                    {stepIndex > 0 ? "Back: " + steps[stepIndex - 1].label : "Prev lesson"}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={stepIndex === steps.length - 1 && isLast}
                  onClick={function () {
                    if (stepIndex < steps.length - 1) goToStep(stepIndex + 1);
                    else onNavigate("/lesson/" + (lesson.id + 1));
                  }}
                  className={
                    "flex h-11 min-w-0 items-center justify-center gap-1.5 truncate rounded-md px-3 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 " +
                    (stepHasPrimary
                      ? "border border-line text-paper hover:border-muted/60"
                      : "btn btn-accent font-sans normal-case tracking-normal")
                  }
                >
                  <span className="truncate">
                    {stepIndex < steps.length - 1
                      ? "Next: " + steps[stepIndex + 1].label
                      : "Next lesson"}
                  </span>
                  <Icon name="arrowRight" size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
