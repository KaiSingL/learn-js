import { useEffect, useMemo, useRef, useState } from "react";
import { QUIZ_RESET_EVENT, readQuizStorage, writeQuizStorage } from "../lib/quizStorage.js";
import { shuffleQuizItems } from "../lib/quizShuffle.js";
import {
  migratePicked,
  optionKey,
  pickedOptionIndex,
  questionKey,
} from "../lib/quizPicks.js";
import { Prose } from "../lib/proseCode.jsx";
import CodeBlock from "./CodeBlock.jsx";
import Icon from "./Icon.jsx";

// Split a question that embeds a code snippet ("var x = 1; ... What is x?")
// into a code block plus the actual question, so code reads as code.
// Conservative: only when the snippet starts like code, contains a
// statement separator, and ends with a plain question sentence.
function splitQuestionCode(item) {
  if (item.code) return { code: item.code, question: item.q };
  const match = /^(.+;\s*)([A-Z][^;{}]*\?)$/.exec(item.q.trim());
  if (!match) return { code: null, question: item.q };
  const code = match[1].trim();
  if (!/^(var|let|const|function|console\.|if|for|while|return|\{|\()/.test(code)) {
    return { code: null, question: item.q };
  }
  // One statement per line reads better than one long line.
  const lines = code
    .split(/;\s*/)
    .filter(Boolean)
    .map(function (part) {
      return part + ";";
    })
    .join("\n");
  return { code: lines, question: match[2].trim() };
}

function optionLooksLikeCode(option) {
  return /^["'`{[(]|===|!==|==|=>|\w+\(|\w+\.\w+/.test(option.trim());
}

// A quiz or inline check. When `id` is provided the answers persist to
// localStorage and are restored on reload; the DOM container id becomes
// "quiz-" + id (sanitized) so tests can target a specific quiz.
// With `oneAtATime` (the Final Check) questions advance one by one with a
// Question x of y position and a result summary; storage, deterministic
// shuffle and review scheduling are unchanged. Single-question checks
// (mystery, quick check) render exactly one question with no navigation.
export default function Quiz({
  items: sourceItems,
  id,
  label = "Knowledge check",
  onAnswer,
  onPrimaryChange,
  oneAtATime = false,
}) {
  const items = useMemo(
    function () {
      return shuffleQuizItems(sourceItems, (id || label) + "");
    },
    [sourceItems, id, label]
  );
  const storageId = id ? id + "-shuffled-v1" : id;
  const [picked, setPicked] = useState(function () {
    if (!storageId || typeof window === "undefined") return {};
    const stored = readQuizStorage(window.localStorage);
    return migratePicked(stored[storageId] || {}, items);
  });
  const [current, setCurrent] = useState(function () {
    // Resume at the first unanswered question; a finished check opens on
    // its result summary.
    for (let i = 0; i < items.length; i += 1) {
      if (picked[questionKey(items[i])] === undefined) return i;
    }
    return items.length;
  });
  const questionRef = useRef(null);
  const summaryRef = useRef(null);
  const feedbackRefs = useRef({});
  const previousCurrentRef = useRef(current);

  // Advancing one question at a time unmounts the clicked button, so
  // move focus to the new question (or the summary) instead of
  // dropping it on the page body.
  useEffect(
    function () {
      if (!oneAtATime) return;
      if (previousCurrentRef.current === current) return;
      previousCurrentRef.current = current;
      const target = current >= items.length ? summaryRef.current : questionRef.current;
      if (target) target.focus();
    },
    [current, items.length, oneAtATime]
  );

  // Persist the migrated form once, so a legacy index pick is locked
  // to the option it resolved to under today's shuffle instead of
  // being re-resolved against a future shuffle on every load.
  useEffect(
    function () {
      if (!storageId || typeof window === "undefined") return;
      const all = readQuizStorage(window.localStorage);
      const stored = all[storageId];
      if (!stored) return;
      const migrated = migratePicked(stored, items);
      if (JSON.stringify(stored) === JSON.stringify(migrated)) return;
      if (Object.keys(migrated).length === 0) delete all[storageId];
      else all[storageId] = migrated;
      writeQuizStorage(window.localStorage, all);
    },
    [storageId, items]
  );

  useEffect(
    function () {
      if (!id || typeof window === "undefined") return undefined;
      function reread() {
        const stored = readQuizStorage(window.localStorage);
        const next = migratePicked(stored[storageId] || {}, items);
        setPicked(next);
        let first = items.length;
        for (let i = 0; i < items.length; i += 1) {
          if (next[questionKey(items[i])] === undefined) {
            first = i;
            break;
          }
        }
        setCurrent(first);
      }
      window.addEventListener(QUIZ_RESET_EVENT, reread);
      return function () {
        window.removeEventListener(QUIZ_RESET_EVENT, reread);
      };
    },
    [storageId, items]
  );

  function writeThrough(next) {
    setPicked(next);
    if (!id || typeof window === "undefined") return;
    const all = readQuizStorage(window.localStorage);
    if (Object.keys(next).length === 0) {
      delete all[storageId];
    } else {
      all[storageId] = next;
    }
    writeQuizStorage(window.localStorage, all);
  }

  function choose(question, option) {
    const key = questionKey(items[question]);
    if (picked[key] !== undefined) return;
    const next = {};
    for (const existing in picked) next[existing] = picked[existing];
    // Store the picked option's stable identity, not its shuffled
    // position, so reordering options cannot change what was picked.
    next[key] = optionKey(items[question].options[option]);
    writeThrough(next);
    if (onAnswer) onAnswer(items[question], option === items[question].answer, question);
    // Answering disables every option, including the focused one, which
    // would drop focus on the body. Move it to the explanation instead:
    // the next thing to read, with Next question one Tab beyond it.
    window.requestAnimationFrame(function () {
      const feedback = feedbackRefs.current[question];
      if (feedback) feedback.focus();
    });
  }

  function reset() {
    writeThrough({});
    setCurrent(0);
    // The reset button unmounts once no answers remain, and when the
    // first question is already showing no navigation effect fires, so
    // move focus to the first question explicitly.
    window.requestAnimationFrame(function () {
      if (questionRef.current) questionRef.current.focus();
    });
  }

  let answeredCount = 0;
  let correctCount = 0;
  for (let i = 0; i < items.length; i += 1) {
    const pickIndex = pickedOptionIndex(items[i], picked[questionKey(items[i])]);
    if (pickIndex !== -1) answeredCount += 1;
    if (pickIndex === items[i].answer) correctCount += 1;
  }
  const answered = answeredCount === items.length;

  const domId = id ? "quiz-" + id.replace(/[^a-zA-Z0-9-]/g, "-") : undefined;
  const showSummary = oneAtATime && current >= items.length;
  const visibleIndexes = oneAtATime
    ? showSummary
      ? []
      : [Math.min(current, items.length - 1)]
    : items.map(function (_, index) {
        return index;
      });

  // The accent Next question button exists only once the visible
  // question is answered. Report that so the lesson's bottom Next is
  // demoted while this step carries its own accent primary. It also
  // stays demoted until every question is answered: Next: My note is
  // still clickable, but it should not hint that leaving is the
  // suggested move before the check is complete. Once complete, the
  // summary lets bottom Next become the accent primary again.
  const visibleItem = visibleIndexes.length > 0 ? items[visibleIndexes[0]] : null;
  const hasAccentPrimary =
    oneAtATime &&
    (!answered ||
      (visibleItem !== null &&
        pickedOptionIndex(visibleItem, picked[questionKey(visibleItem)]) !== -1));
  useEffect(
    function () {
      if (!onPrimaryChange) return undefined;
      onPrimaryChange(hasAccentPrimary);
      return function () {
        onPrimaryChange(false);
      };
    },
    [hasAccentPrimary, onPrimaryChange]
  );

  return (
    <div id={domId}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <span className="eyebrow">{label}</span>
        <span className="mono text-[11px] text-muted">
          {oneAtATime && !showSummary
            ? "Question " + (Math.min(current, items.length - 1) + 1) + " of " + items.length
            : null}
          {answeredCount > 0
            ? (oneAtATime && !showSummary ? " · " : "") + correctCount + " correct"
            : null}
        </span>
      </div>

      {showSummary ? (
        <div>
          <p ref={summaryRef} tabIndex={-1} className="text-[20px] font-semibold leading-[1.35] text-paper outline-none">
            {correctCount} of {items.length} correct
          </p>
          <p className="lesson-prose-sm mt-2 text-muted">
            {correctCount === items.length
              ? "Every question right. The model is holding; write it in your own words next."
              : "Missed questions are scheduled for review. Look back at the ones that caught you, then try again when ready."}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={function () {
                setCurrent(0);
              }}
              className="btn h-9 px-4"
            >
              Review answers
            </button>
            <button type="button" onClick={reset} className="btn h-9 px-4">
              Try again
            </button>
          </div>
        </div>
      ) : null}

      <div className="space-y-8">
        {visibleIndexes.map(function (questionIndex) {
          const item = items[questionIndex];
          const selected = pickedOptionIndex(item, picked[questionKey(item)]);
          const revealed = selected !== -1;
          const correct = selected === item.answer;
          const split = splitQuestionCode(item);

          return (
            <div
              key={questionIndex}
              role="group"
              aria-label={"Question " + (questionIndex + 1) + " of " + items.length}
            >
              {split.code ? (
                <CodeBlock kindLabel="Example" code={split.code} runnable={false} minimal />
              ) : null}
              <p
                ref={questionIndex === visibleIndexes[0] ? questionRef : undefined}
                tabIndex={-1}
                className="lesson-prose mt-3 font-medium text-paper outline-none [overflow-wrap:anywhere]"
              >
                <Prose text={split.question} />
              </p>
              <div className="mt-4 max-w-[65ch] space-y-2">
                {item.options.map(function (option, optionIndex) {
                  const isAnswer = optionIndex === item.answer;
                  const isPicked = selected === optionIndex;
                  let tone = "border-line text-paper/85 hover:border-muted/60 hover:text-paper";
                  if (revealed && isAnswer) tone = "border-good/60 text-paper";
                  else if (revealed && isPicked) tone = "border-danger/60 text-paper";
                  else if (revealed) tone = "border-line/60 text-muted";

                  return (
                    <button
                      key={optionIndex}
                      type="button"
                      disabled={revealed}
                      aria-pressed={isPicked}
                      onClick={function () {
                        choose(questionIndex, optionIndex);
                      }}
                      className={
                        "flex w-full items-start gap-3 rounded-md border px-3.5 py-3 text-left transition-colors disabled:cursor-default " +
                        tone
                      }
                    >
                      <span className="mono mt-0.5 shrink-0 text-[11px] text-muted">
                        {String.fromCharCode(65 + optionIndex)}
                      </span>
                      <span
                        className={
                          "min-w-0 flex-1 text-[14px] leading-[1.65] [overflow-wrap:anywhere] " +
                          (optionLooksLikeCode(option) ? "mono text-[13px]" : "")
                        }
                      >
                        {option}
                      </span>
                      {revealed && isAnswer ? (
                        <span className="flex shrink-0 items-center gap-1.5 text-good">
                          <Icon name="check" size={14} />
                          <span className="mono text-[10px] uppercase tracking-wide">
                            correct answer
                          </span>
                        </span>
                      ) : null}
                      {revealed && isPicked && !isAnswer ? (
                        <span className="flex shrink-0 items-center gap-1.5 text-danger">
                          <Icon name="close" size={14} />
                          <span className="mono text-[10px] uppercase tracking-wide">
                            your pick
                          </span>
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              {revealed ? (
                <div
                  ref={function (element) {
                    feedbackRefs.current[questionIndex] = element;
                  }}
                  tabIndex={-1}
                  className="left-rule mt-4 outline-none"
                  aria-live="polite"
                >
                  <p className="flex items-center gap-2 text-[14px] font-semibold text-paper">
                    <Icon
                      name={correct ? "check" : "close"}
                      size={14}
                      className={correct ? "text-good" : "text-danger"}
                    />
                    {correct ? "Correct" : "Not quite"}
                  </p>
                  <p className="lesson-prose-sm mt-1.5 [overflow-wrap:anywhere]">
                    <Prose text={item.why} />
                  </p>
                </div>
              ) : null}

              {oneAtATime ? (
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  {questionIndex > 0 ? (
                    <button
                      type="button"
                      onClick={function () {
                        setCurrent(questionIndex - 1);
                      }}
                      className="btn h-9 px-4"
                    >
                      Previous question
                    </button>
                  ) : null}
                  {revealed ? (
                    <button
                      type="button"
                      onClick={function () {
                        setCurrent(questionIndex + 1);
                      }}
                      className="btn btn-accent h-9 px-4"
                    >
                      {questionIndex + 1 < items.length ? "Next question" : "See result"}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {!oneAtATime && answeredCount > 0 ? (
        <button
          type="button"
          onClick={reset}
          className="mono mt-4 text-[11px] uppercase tracking-wide text-muted transition-colors hover:text-paper"
        >
          {answered ? "Try again" : "Reset answers"}
        </button>
      ) : null}
      {oneAtATime && !showSummary && answeredCount > 0 ? (
        <button
          type="button"
          onClick={reset}
          className="mono mt-6 text-[11px] uppercase tracking-wide text-muted transition-colors hover:text-paper"
        >
          Reset answers
        </button>
      ) : null}
    </div>
  );
}
