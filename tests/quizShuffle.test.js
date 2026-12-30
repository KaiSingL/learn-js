import { describe, expect, test } from "bun:test";
import { LESSONS } from "../src/data/lessons.js";
import { shuffleQuizItems } from "../src/lib/quizShuffle.js";

describe("quizShuffle", function () {
  test("preserves the correct option text and spreads answer positions", function () {
    const counts = [0, 0, 0, 0];
    let total = 0;

    for (const lesson of LESSONS) {
      const groups = [
        { items: lesson.quiz, seed: "lesson-" + lesson.id + "-quiz" },
        ...lesson.concepts
          .filter(function (concept) {
            return concept.check;
          })
          .map(function (concept) {
            return {
              items: [concept.check],
              seed: "lesson-" + lesson.id + "-concept-" + concept.heading,
            };
          }),
      ];

      for (const group of groups) {
        const shuffled = shuffleQuizItems(group.items, group.seed);
        shuffled.forEach(function (item, index) {
          expect(item.options[item.answer]).toBe(
            group.items[index].options[group.items[index].answer]
          );
          expect([...item.options].sort()).toEqual([...group.items[index].options].sort());
          counts[item.answer] += 1;
          total += 1;
        });
      }
    }

    expect(total).toBeGreaterThan(100);
    for (const count of counts) {
      expect(count).toBeGreaterThan(total * 0.1);
      expect(count).toBeLessThan(total * 0.45);
    }
  });
});
