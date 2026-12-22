import { LESSONS } from "../src/data/lessons.js";
import { splitProse } from "../src/lib/proseCode.js";
const lesson = LESSONS.find(l => l.id === 12);
const fields = [];
fields.push(["intro", lesson.intro]);
fields.push(["goal", lesson.goal]);
fields.push(["realTalk", lesson.realTalk]);
fields.push(["exercise", lesson.exercise]);
for (const c of lesson.concepts) {
  fields.push(["C: " + c.heading.slice(0, 24), c.text]);
  if (c.check) { fields.push(["check q", c.check.q]); fields.push(["check why", c.check.why]); for (const o of c.check.options) fields.push(["check opt", o]); }
}
for (const q of lesson.quiz) { fields.push(["quiz", q.q]); fields.push(["quiz why", q.why]); for (const o of q.options) fields.push(["quiz opt", o]); }
for (const s of lesson.solutions) fields.push(["solution note", s.note]);
for (const [tag, text] of fields) {
  const marked = splitProse(text).map(r => (r.code ? "\u3010" + r.text + "\u3011" : r.text)).join("");
  if (marked !== text) console.log("== " + tag + "\n" + marked + "\n");
}
