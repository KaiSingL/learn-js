import { describe, expect, test } from "bun:test";
import { LESSONS } from "../src/data/lessons.js";
import { getMystery } from "../src/data/mysteries.js";
import {
  isCorrectPick,
  migratePicked,
  optionKey,
  pickedOptionIndex,
  questionKey,
} from "../src/lib/quizPicks.js";
import { shuffleQuizItems } from "../src/lib/quizShuffle.js";

function reversed(item) {
  return {
    ...item,
    options: [...item.options].reverse(),
    answer: item.options.length - 1 - item.answer,
  };
}

describe("stable option identity", function () {
  const item = {
    q: "What does b hold?",
    options: ["5", "10", "undefined", "a reference to a"],
    answer: 1,
  };

  test("reversing option order preserves the picked text and correctness", function () {
    for (const pickText of item.options) {
      const stored = { [questionKey(item)]: optionKey(pickText) };
      const flipped = reversed(item);
      const picked = migratePicked(stored, [flipped]);
      const value = picked[questionKey(flipped)];
      expect(flipped.options[pickedOptionIndex(flipped, value)]).toBe(pickText);
      expect(isCorrectPick(flipped, value)).toBe(pickText === "10");
    }
  });

  test("a pick survives reshuffling after the source options are reordered", function () {
    const shuffled = shuffleQuizItems([item], "lesson-1-quiz")[0];
    const pickText = shuffled.options[2];
    const stored = { [questionKey(shuffled)]: optionKey(pickText) };
    // Reorder the authored options, then shuffle again: the display
    // order changes, the picked option must not.
    const reshuffled = shuffleQuizItems([reversed(item)], "lesson-1-quiz")[0];
    const picked = migratePicked(stored, [reshuffled]);
    const value = picked[questionKey(reshuffled)];
    expect(reshuffled.options[pickedOptionIndex(reshuffled, value)]).toBe(pickText);
    expect(isCorrectPick(reshuffled, value)).toBe(pickText === "10");
  });

  test("legacy shuffled-index picks migrate through the current shuffle", function () {
    const shuffled = shuffleQuizItems([item], "lesson-1-quiz")[0];
    // Both legacy shapes: numeric question index and question key,
    // each holding the shuffled option index the learner clicked.
    for (const stored of [{ 0: 2 }, { [questionKey(shuffled)]: 2 }]) {
      const picked = migratePicked(stored, [shuffled]);
      const value = picked[questionKey(shuffled)];
      expect(value).toBe(optionKey(shuffled.options[2]));
      expect(isCorrectPick(shuffled, value)).toBe(shuffled.options[2] === "10");
    }
  });

  test("out-of-range legacy indices and stale option keys are dropped", function () {
    expect(migratePicked({ 0: 9 }, [item])).toEqual({});
    expect(migratePicked({ 0: -1 }, [item])).toEqual({});
    expect(
      migratePicked({ [questionKey(item)]: optionKey("edited away") }, [item])
    ).toEqual({});
  });

  test("every authored question has distinct option keys", function () {
    const items = [];
    for (const lesson of LESSONS) {
      items.push(...lesson.quiz);
      for (const concept of lesson.concepts) {
        if (concept.check) items.push(concept.check);
      }
      const mystery = getMystery(lesson.id);
      if (mystery) items.push(mystery);
    }
    expect(items.length).toBeGreaterThan(100);
    for (const entry of items) {
      const keys = entry.options.map(optionKey);
      expect(new Set(keys).size).toBe(entry.options.length);
    }
  });
});
