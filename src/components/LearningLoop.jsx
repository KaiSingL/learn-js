import { useEffect, useRef, useState } from "react";
import { getMystery } from "../data/mysteries.js";
import {
  applyModelSave,
  dueReviews,
  gradeReview,
  readLearningLoop,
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
      answer: item.options[item.answer] + ", " + item.why,
    });
  });
}

export function MysteryPrediction({ lesson }) {
  const mystery = getMystery(lesson.id);
  if (!mystery) return null;
  return (
    <div>
      <div className="eyebrow mb-3">Mystery first</div>
      <h3 className="max-w-[32ch] text-[20px] font-semibold leading-[1.3] text-paper sm:text-[22px]">
        Predict before you read
      </h3>
      <p className="lesson-prose mt-3">
        Make one prediction. A wrong guess is useful: it shows exactly which part of the machine
        your current model is missing.
      </p>
      <div className="mt-6">
      <Quiz
        items={[mystery]}
        id={"lesson-" + lesson.id + "-mystery"}
        label={"Lesson " + lesson.id + " mystery"}
          onAnswer={function (item, correct) {
            if (!correct) scheduleWrongAnswer(lesson.id, "lesson-" + lesson.id + "-mystery", item);
          }}
        />
      </div>
    </div>
  );
}

export function MyModel({ lesson, onPrimaryChange }) {
  const [text, setText] = useState(function () {
    if (typeof window === "undefined") return "";
    return readLearningLoop(window.localStorage).models[String(lesson.id)] || "";
  });
  const [savedText, setSavedText] = useState(function () {
    if (typeof window === "undefined") return "";
    return readLearningLoop(window.localStorage).models[String(lesson.id)] || "";
  });
  const [saved, setSaved] = useState(false);
  const [cleared, setCleared] = useState(false);
  const statusRef = useRef(null);

  useEffect(
    function () {
      function reread() {
        const stored = readLearningLoop(window.localStorage).models[String(lesson.id)] || "";
        setText(stored);
        setSavedText(stored);
        setSaved(false);
        setCleared(false);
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
    let result = null;
    updateLoop(function (state) {
      result = applyModelSave(state, lesson.id, lesson.title, model);
      return result.state;
    });
    if (!result || !result.changed) return;
    setSavedText(model);
    setText(model);
    setSaved(!result.cleared);
    setCleared(result.cleared);
    // Saving disables the Save button (nothing left to save), which
    // would drop focus on the body. Move it to the saved status, so
    // Tab continues forward to Mark complete and the bottom Next.
    window.requestAnimationFrame(function () {
      if (statusRef.current) statusRef.current.focus();
    });
  }

  const prompt =
    lesson.notePrompt ||
    lesson.modelPrompt ||
    "Explain " +
      lesson.title +
      " in your own words: how does this machine work, and why is it designed this way?";
  const keyTerms = Array.isArray(lesson.noteTerms || lesson.keyTerms) ? lesson.noteTerms || lesson.keyTerms : null;
  const coverHeadings = keyTerms
    ? null
    : (lesson.concepts || []).slice(0, 4).map(function (concept) {
        return concept.heading;
      });
  const hasText = text.trim().length > 0;
  const dirty = text.trim() !== savedText;
  const canSave = dirty;

  // Save carries the accent only while there is something to save.
  // Report that so the lesson's bottom Next is demoted exactly then,
  // and is the accent primary once the note is saved or untouched.
  useEffect(
    function () {
      if (!onPrimaryChange) return undefined;
      onPrimaryChange(canSave);
      return function () {
        onPrimaryChange(false);
      };
    },
    [canSave, onPrimaryChange]
  );

  return (
    <div>
      <div className="eyebrow mb-3">My note</div>
      <h3 className="max-w-[36ch] text-[20px] font-semibold leading-[1.35] text-paper sm:text-[22px]">
        {prompt}
      </h3>
      <p className="lesson-prose-sm mt-3 text-muted">
        One or two lines is enough. Saving schedules a recall check for tomorrow.
      </p>
      {keyTerms && keyTerms.length > 0 ? (
        <p className="mt-4 flex max-w-[65ch] flex-wrap items-center gap-2">
          <span className="eyebrow">Key terms</span>
          {keyTerms.map(function (term) {
            return (
              <span
                key={term}
                className="mono rounded-full border border-line px-2.5 py-1 text-[11px] text-paper/85"
              >
                {term}
              </span>
            );
          })}
        </p>
      ) : coverHeadings && coverHeadings.length > 0 ? (
        <div className="mt-4">
          <div className="eyebrow mb-2">Try to cover</div>
          <ul className="max-w-[65ch] space-y-1">
            {coverHeadings.map(function (heading) {
              return (
                <li key={heading} className="flex gap-2.5 text-[14px] leading-[1.65] text-paper/80">
                  <span aria-hidden="true" className="text-muted">
                    –
                  </span>
                  <span>{heading}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      <label className="sr-only" htmlFor={"my-note-" + lesson.id}>
        My note for lesson {lesson.id}
      </label>
      <textarea
        id={"my-note-" + lesson.id}
        value={text}
        onChange={function (event) {
          setText(event.target.value);
          setSaved(false);
          setCleared(false);
        }}
        rows={4}
        placeholder="In my own words: …"
        className="mt-5 w-full max-w-[65ch] resize-y rounded-md border border-line bg-card2 px-3.5 py-3 text-[15px] leading-[1.75] text-paper outline-none placeholder:text-muted focus:border-accent/60"
      />
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={!canSave}
          className={
            "btn h-10 px-5 disabled:opacity-40 " + (canSave ? "btn-accent" : "")
          }
        >
          {hasText ? "Save my note" : "Clear my note"}
        </button>
        {saved ? (
          <span
            ref={statusRef}
            tabIndex={-1}
            className="flex items-center gap-1.5 text-[13px] text-good outline-none"
          >
            <Icon name="check" size={13} />
            Saved, recall tomorrow
          </span>
        ) : cleared ? (
          <span
            ref={statusRef}
            tabIndex={-1}
            className="flex items-center gap-1.5 text-[13px] text-muted outline-none"
          >
            <Icon name="check" size={13} />
            Note and recall cleared
          </span>
        ) : !dirty && savedText ? (
          <span className="text-[13px] text-muted">Saved. Edit to reschedule recall.</span>
        ) : null}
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
    <section id="review-queue" className="rounded-card border border-line bg-card p-5 lg:p-6">
      <div className="eyebrow mb-2">Review queue: retrieve before you reread</div>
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
                Lesson {review.lessonId} · {review.kind === "model" ? "my note" : "missed question"}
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
