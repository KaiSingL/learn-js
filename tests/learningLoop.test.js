import { describe, expect, test } from "bun:test";
import { MYSTERIES } from "../src/data/mysteries.js";
import { LESSONS } from "../src/data/lessons.js";
import {
  dueReviews,
  emptyLearningLoop,
  gradeReview,
  parseLearningLoop,
  saveModel,
  scheduleReview,
  serializeLearningLoop,
} from "../src/lib/learningLoop.js";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 31);

describe("mystery predictions", function () {
  test("every lesson opens with one complete mystery", function () {
    LESSONS.forEach(function (lesson) {
      const mystery = MYSTERIES[lesson.id];
      expect(mystery).toBeDefined();
      expect(mystery.q.length).toBeGreaterThan(10);
      expect(mystery.code.length).toBeGreaterThan(10);
      expect(mystery.options.length).toBe(4);
      expect(mystery.answer).toBeGreaterThanOrEqual(0);
      expect(mystery.answer).toBeLessThan(mystery.options.length);
      expect(mystery.why.length).toBeGreaterThan(30);
      expect(mystery.code).not.toContain("// ->");
    });
    // The options predict printed output, so the question asks for output.
    expect(MYSTERIES[1].q).toBe("What does console.log(first.name) print?");
  });
});

describe("spaced review queue", function () {
  test("a missed item returns tomorrow and does not duplicate", function () {
    const review = {
      id: "question:lesson-12:order",
      lessonId: 12,
      kind: "question",
      prompt: "Why callback after sync?",
      answer: "Reactions queue as microtasks.",
    };
    let state = scheduleReview(emptyLearningLoop(), review, NOW);
    state = scheduleReview(state, review, NOW);
    expect(state.reviews.length).toBe(1);
    expect(dueReviews(state, NOW).length).toBe(0);
    expect(dueReviews(state, NOW + DAY).length).toBe(1);
  });

  test("got it stretches the gap; again resets it", function () {
    let state = scheduleReview(
      emptyLearningLoop(),
      { id: "model:12", lessonId: 12, kind: "model", prompt: "Explain", answer: "Queues wait." },
      NOW
    );
    state = gradeReview(state, "model:12", true, NOW + DAY);
    expect(state.reviews[0].stage).toBe(1);
    expect(state.reviews[0].dueAt).toBe(NOW + DAY + 3 * DAY);
    state = gradeReview(state, "model:12", false, NOW + 4 * DAY);
    expect(state.reviews[0].stage).toBe(0);
    expect(state.reviews[0].dueAt).toBe(NOW + 5 * DAY);
  });

  test("models and reviews survive a storage round trip", function () {
    let state = saveModel(emptyLearningLoop(), 12, "Call stack is the workspace.");
    state = scheduleReview(
      state,
      { id: "model:12", lessonId: 12, kind: "model", prompt: "Explain", answer: "Workspace." },
      NOW
    );
    expect(parseLearningLoop(serializeLearningLoop(state))).toEqual(state);
    expect(parseLearningLoop("not json")).toEqual(emptyLearningLoop());
  });
});
