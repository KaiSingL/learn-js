// Quiz picks are keyed by a stable question key, and the picked value is
// a stable option key (a hash of the option text), never a position.
// Reordering questions or options, or a shuffle seed change, therefore
// cannot silently reattach a stored pick to a different question or a
// different option. Legacy picks stored as a shuffled option index
// migrate on read, resolved through the current shuffle order.

function hashText(source) {
  let hash = 5381;
  for (let i = 0; i < source.length; i += 1) {
    hash = ((hash << 5) + hash + source.charCodeAt(i)) | 0;
  }
  return (hash >>> 0).toString(36);
}

export function questionKey(item) {
  return "q" + hashText(item.q + "|" + item.options[item.answer]);
}

export function optionKey(optionText) {
  return "o" + hashText(String(optionText));
}

// Index of the picked option in the item's current option order, or -1
// when there is no pick or the picked option no longer exists.
export function pickedOptionIndex(item, pickedValue) {
  if (typeof pickedValue !== "string") return -1;
  for (let i = 0; i < item.options.length; i += 1) {
    if (optionKey(item.options[i]) === pickedValue) return i;
  }
  return -1;
}

export function isCorrectPick(item, pickedValue) {
  return pickedOptionIndex(item, pickedValue) === item.answer;
}

// Normalize stored picks to { questionKey: optionKey }. `items` must be
// in their current (shuffled) display order: a legacy numeric value is
// an index into that order, so it resolves to the option text sitting
// there now, which is the option the learner saw when they picked it
// under the same shuffle. A stored option key that matches no current
// option (the option text was edited or removed) is dropped rather
// than guessed at.
export function migratePicked(stored, items) {
  const picked = {};
  if (!stored || typeof stored !== "object") return picked;
  items.forEach(function (item, index) {
    const key = questionKey(item);
    const value =
      stored[key] !== undefined ? stored[key] : stored[String(index)];
    if (typeof value === "string") {
      if (pickedOptionIndex(item, value) !== -1) picked[key] = value;
    } else if (
      typeof value === "number" &&
      value >= 0 &&
      value < item.options.length &&
      value === Math.floor(value)
    ) {
      picked[key] = optionKey(item.options[value]);
    }
  });
  return picked;
}
