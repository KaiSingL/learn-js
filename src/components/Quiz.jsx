import { useEffect, useMemo, useState } from "react";
import { QUIZ_RESET_EVENT, readQuizStorage, writeQuizStorage } from "../lib/quizStorage.js";
import { shuffleQuizItems } from "../lib/quizShuffle.js";
import { Prose } from "../lib/proseCode.jsx";
import CodeBlock from "./CodeBlock.jsx";
import Icon from "./Icon.jsx";

// A quiz or inline check. When `id` is provided the answers persist to
// localStorage and are restored on reload; the DOM container id becomes
// "quiz-" + id (sanitized) so tests can target a specific quiz.
export default function Quiz({ items: sourceItems, id, label = "Knowledge check", onAnswer }) {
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
    return stored[storageId] || {};
  });

  useEffect(
    function () {
      if (!id || typeof window === "undefined") return undefined;
      function reread() {
        const stored = readQuizStorage(window.localStorage);
        setPicked(stored[storageId] || {});
      }
      window.addEventListener(QUIZ_RESET_EVENT, reread);
      return function () {
        window.removeEventListener(QUIZ_RESET_EVENT, reread);
      };
    },
    [storageId]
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
    if (picked[question] !== undefined) return;
    const next = {};
    for (const key in picked) next[key] = picked[key];
    next[question] = option;
    writeThrough(next);
    if (onAnswer) onAnswer(items[question], option === items[question].answer, question);
  }

  function reset() {
    writeThrough({});
  }

  const answered = Object.keys(picked).length === items.length;
  let correctCount = 0;
  for (let i = 0; i < items.length; i += 1) {
    if (picked[i] === items[i].answer) correctCount += 1;
  }

  const domId = id ? "quiz-" + id.replace(/[^a-zA-Z0-9-]/g, "-") : undefined;

  return (
    <div id={domId} className="rounded-panel border border-line bg-card p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          <span className="mono text-[11px] font-semibold uppercase tracking-[0.12em]">{label}</span>
        </div>
        <span className="mono text-[10px] text-muted">
          {Object.keys(picked).length}/{items.length}
          {Object.keys(picked).length > 0 ? " · " + correctCount + " correct" : ""}
        </span>
      </div>

      <div className="space-y-4">
        {items.map(function (item, questionIndex) {
          const selected = picked[questionIndex];
          const revealed = selected !== undefined;
          const correct = selected === item.answer;

          return (
            <div key={questionIndex} role="group" aria-label={"Question " + (questionIndex + 1)}>
              <p className="text-[12.5px] leading-[1.75] text-paper/85 [overflow-wrap:anywhere]">
                <span className="mono mr-1.5 text-muted">{questionIndex + 1}.</span>
                <Prose text={item.q} />
              </p>
              {item.code ? <CodeBlock code={item.code} className="mt-2" /> : null}
              <div className="mt-2 space-y-1.5">
                {item.options.map(function (option, optionIndex) {
                  const isAnswer = optionIndex === item.answer;
                  const isPicked = selected === optionIndex;
                  let tone = "border-line bg-card2 text-muted hover:text-paper";
                  if (revealed && isAnswer) tone = "border-good/40 bg-good/10 text-good";
                  else if (revealed && isPicked) tone = "border-danger/40 bg-danger/10 text-danger";
                  else if (revealed) tone = "border-line/60 bg-card2/60 text-muted/70";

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
                        "flex w-full items-start gap-2 rounded-md border px-2.5 py-2 text-left transition-colors disabled:cursor-default " +
                        tone
                      }
                    >
                      <span className="mono mt-0.5 text-[10px] opacity-60">
                        {String.fromCharCode(65 + optionIndex)}
                      </span>
                      <span className="mono min-w-0 flex-1 text-[11.5px] leading-[1.65] [overflow-wrap:anywhere]">
                        {option}
                      </span>
                      {revealed && isAnswer ? (
                        <Icon name="check" size={12} className="ml-auto mt-0.5 shrink-0" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
              {revealed ? (
                <p
                  className={
                    "mono mt-2 text-[10.5px] leading-[1.7] [overflow-wrap:anywhere] " +
                    (correct ? "text-good" : "text-muted")
                  }
                >
                  {correct ? "Correct. " : "Not quite. "}
                  {item.why}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      {Object.keys(picked).length > 0 ? (
        <button
          type="button"
          onClick={reset}
          className="mono mt-3 text-[10px] uppercase tracking-wide text-muted transition-colors hover:text-paper"
        >
          {answered ? "Try again" : "Reset answers"}
        </button>
      ) : null}
    </div>
  );
}
