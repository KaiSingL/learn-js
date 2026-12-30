// Deterministically shuffle each question's options so the correct answer
// is not predictably in the same slot, while keeping the order stable
// across reloads for the same question.
export function shuffleQuizItems(items, seedText) {
  return items.map(function (item, itemIndex) {
    const options = item.options.map(function (option, optionIndex) {
      return { option: option, isAnswer: optionIndex === item.answer };
    });

    let seed = 1779033703 ^ seedText.length;
    const seedSource =
      seedText + "|" + itemIndex + "|" + item.q + "|" + item.options.join("|");
    for (let i = 0; i < seedSource.length; i += 1) {
      seed = Math.imul(seed ^ seedSource.charCodeAt(i), 3432918353);
      seed = (seed << 13) | (seed >>> 19);
    }

    function nextRandom() {
      seed = (seed + 0x6d2b79f5) | 0;
      let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    }

    for (let i = options.length - 1; i > 0; i -= 1) {
      const swapIndex = Math.floor(nextRandom() * (i + 1));
      const optionToSwap = options[i];
      options[i] = options[swapIndex];
      options[swapIndex] = optionToSwap;
    }

    return {
      ...item,
      options: options.map(function (entry) {
        return entry.option;
      }),
      answer: options.findIndex(function (entry) {
        return entry.isAnswer;
      }),
    };
  });
}
