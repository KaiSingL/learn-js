// Group checklist rules into actions to take and facts to know, so the
// Rules step reads as prose groups instead of one uniform mono list.
// Imperative openers are actions; descriptive statements are facts.
// Long groups split so no group runs past a scannable chunk.
const ACTION_VERB =
  /^(await only|let the|call the|use|check|write|prefer|avoid|never|always|return|keep|name|declare|put|read|create|build|pass|give|make|start|wrap|test|compare|store|assign|append|capture|construct|forward|rebuild|register|restore|link|borrow|inspect|resolve|reject|clone|copy|throw only|do not|don't)\b/i;
const MAX_GROUP = 6;

export function groupRules(checklist) {
  const actions = [];
  const facts = [];
  (checklist || []).forEach(function (item) {
    if (ACTION_VERB.test(item.trim())) actions.push(item);
    else facts.push(item);
  });
  const groups = [];
  [["Do this", actions], ["Know this", facts]].forEach(function (pair) {
    const label = pair[0];
    const items = pair[1];
    for (let i = 0; i < items.length; i += MAX_GROUP) {
      groups.push({
        label: i === 0 ? label : label + ", continued",
        items: items.slice(i, i + MAX_GROUP),
      });
    }
  });
  return groups;
}
