import { useEffect, useState } from "react";
import { getMystery } from "../data/mysteries.js";
import {
  dueReviews,
  gradeReview,
  readLearningLoop,
  saveModel,
  scheduleReview,
  writeLearningLoop,
} from "../lib/learningLoop.js";
import { QUIZ_RESET_EVENT } from "../lib/quizStorage.js";
import { navigate } from "../lib/router.js";
import Icon from "./Icon.jsx";
import Quiz from "./Quiz.jsx";

function updateLoop(updater) {
  if (typeof window === "undefined") return;
  const current = readLearningLoop(window.localStorage);
  writeLearningLoop(window.localStorage, updater(current));
}

export function scheduleWrongAnswer(lessonId, quizId, item) {
  updateLoop(function (state) {
    return scheduleReview(state, {
      id: "question:" + quizId + ":" + item.q,
      lessonId,
      kind: "question",
      prompt: item.q,
      answer: item.options[item.answer] + " — " + item.why,
    });
  });
}

export function MysteryPrediction({ lesson }) {
  const mystery = getMystery(lesson.id);
  if (!mystery) return null;
  return (
    <div className="rounded-panel border border-accent/30 bg-accent/5 p-4">
      <div className="mono mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
        Mystery first — predict before you read
      </div>
      <p className="mb-3 text-[12.5px] leading-[1.75] text-paper/80">
        Make one prediction. A wrong guess is useful: it shows exactly which part of the machine
        your current model is missing.
      </p>
      <Quiz
        items={[mystery]}
        id={"lesson-" + lesson.id + "-mystery"}
        label={"Lesson " + lesson.id + " mystery"}
        onAnswer={function (item, correct) {
          if (!correct) scheduleWrongAnswer(lesson.id, "lesson-" + lesson.id + "-mystery", item);
        }}
      />
    </div>
  );
}

export function MyModel({ lesson }) {
  const [text, setText] = useState(function () {
    if (typeof window === "undefined") return "";
    return readLearningLoop(window.localStorage).models[String(lesson.id)] || "";
  });
  const [saved, setSaved] = useState(false);

  useEffect(
    function () {
      function reread() {
        setText(readLearningLoop(window.localStorage).models[String(lesson.id)] || "");
        setSaved(false);
      }
      window.addEventListener(QUIZ_RESET_EVENT, reread);
      return function () {
        window.removeEventListener(QUIZ_RESET_EVENT, reread);
      };
    },
    [lesson.id]
  );

  function save() {
    const model = text.trim();
    updateLoop(function (state) {
      let next = saveModel(state, lesson.id, model);
      if (model) {
        next = scheduleReview(next, {
          id: "model:" + lesson.id,
          lessonId: lesson.id,
          kind: "model",
          prompt: "Explain Lesson " + lesson.id + " — " + lesson.title + " — in your own model.",
          answer: model,
        });
      }
      return next;
    });
    setSaved(true);
  }

  return (
    <div className="rounded-panel border border-line bg-card p-4">
      <div className="mono mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
        My model — say it without the lesson's words
      </div>
      <p className="mb-3 text-[12.5px] leading-[1.75] text-paper/80">
        In one or two lines: how does this machine work, and why is it designed this way? Saving
        schedules a recall check for tomorrow.
      </p>
      <textarea
        value={text}
        onChange={function (event) {
          setText(event.target.value);
          setSaved(false);
        }}
        rows={3}
        placeholder="My model: …"
        className="w-full resize-y rounded-md border border-line bg-card2 px-3 py-2 text-[13px] leading-[1.7] text-paper outline-none placeholder:text-muted focus:border-accent/50"
      />
      <div className="mt-2 flex items-center gap-3">
        <button type="button" onClick={save} disabled={!text.trim()} className="btn h-8 px-3 disabled:opacity-40">
          Save my model
        </button>
        {saved ? <span className="mono text-[10px] text-good">Saved · recall tomorrow</span> : null}
      </div>
    </div>
  );
}

export function ReviewQueue() {
  const [state, setState] = useState(function () {
    if (typeof window === "undefined") return { models: {}, reviews: [] };
    return readLearningLoop(window.localStorage);
  });
  const [revealed, setRevealed] = useState({});

  useEffect(function () {
    function reread() {
      setState(readLearningLoop(window.localStorage));
      setRevealed({});
    }
    window.addEventListener(QUIZ_RESET_EVENT, reread);
    return function () {
      window.removeEventListener(QUIZ_RESET_EVENT, reread);
    };
  }, []);

  const due = dueReviews(state);
  if (due.length === 0) return null;

  function grade(review, remembered) {
    const next = gradeReview(state, review.id, remembered);
    writeLearningLoop(window.localStorage, next);
    setState(next);
  }

  return (
    <section id="review-queue" className="rounded-card border border-accent/30 bg-card p-5 lg:p-6">
      <div className="mono mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
        Review queue — retrieve before you reread
      </div>
      <h2 className="text-[20px] font-bold tracking-[-0.02em]">
        {due.length} {due.length === 1 ? "memory" : "memories"} due
      </h2>
      <p className="mt-1 max-w-[62ch] text-[13px] leading-[1.7] text-muted">
        Answer from memory first, then reveal. “Got it” stretches the next gap; “Again” brings it
        back tomorrow.
      </p>
      <div className="mt-4 space-y-3">
        {due.slice(0, 5).map(function (review) {
          const isRevealed = revealed[review.id] === true;
          return (
            <div key={review.id} className="rounded-panel border border-line bg-card2 p-4">
              <div className="mono text-[10px] uppercase tracking-wide text-muted">
                Lesson {review.lessonId} · {review.kind === "model" ? "my model" : "missed question"}
              </div>
              <p className="mt-1.5 text-[13.5px] leading-[1.7] text-paper">{review.prompt}</p>
              {isRevealed ? (
                <>
                  <p className="mt-3 border-t border-line pt-3 text-[12.5px] leading-[1.75] text-paper/80">
                    {review.answer}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={function () { grade(review, false); }}
                      className="btn h-8 px-3"
                    >
                      Again tomorrow
                    </button>
                    <button
                      type="button"
                      onClick={function () { grade(review, true); }}
                      className="btn btn-accent h-8 px-3"
                    >
                      Got it
                    </button>
                    <button
                      type="button"
                      onClick={function () { navigate("/lesson/" + review.lessonId); }}
                      className="btn h-8 px-3"
                    >
                      Reopen lesson
                      <Icon name="arrowRight" size={12} />
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={function () {
                    setRevealed(function (current) {
                      return { ...current, [review.id]: true };
                    });
                  }}
                  className="btn mt-3 h-8 px-3"
                >
                  Reveal after recalling
                </button>
              )}
            </div>
          );
        })}
      </div>
      {due.length > 5 ? (
        <p className="mono mt-3 text-[10px] text-muted">Showing 5 of {due.length}; the rest stay queued.</p>
      ) : null}
    </section>
  );
}
