import CodeBlock from "./CodeBlock.jsx";
import MemoryDiagram from "./MemoryDiagram.jsx";
import { Prose } from "../lib/proseCode.jsx";
import { scheduleWrongAnswer } from "./LearningLoop.jsx";
import Quiz from "./Quiz.jsx";

// The migrated lesson body: numbered concept segments, one idea each.
// A segment is heading -> short text -> purpose-labelled snippet, plus an
// optional memory sketch and an optional inline check question.
export function ConceptStep({ concept, index, total, lessonId, onPlayground }) {
  return (
            <div
              id={"lesson-" + lessonId + "-concept-" + (index + 1)}
              data-reading-anchor
              className="rounded-panel border border-line bg-card p-4 lg:p-6"
            >
              <div className="mono mb-3 text-[10px] uppercase tracking-[0.14em] text-muted">
                Concept {index + 1} of {total}: one idea, then next
              </div>
              <div className="mb-1.5 flex items-center gap-2">
                <span className="mono shrink-0 rounded border border-line bg-card2 px-1.5 py-0.5 text-[10px] leading-[1.6] text-muted">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="text-[13.5px] font-semibold leading-[1.3] text-paper">
                  <Prose text={concept.heading} />
                </h3>
              </div>
              <p className="text-[12.5px] leading-[1.85] text-paper/80">
                <Prose text={concept.text} />
              </p>
              {concept.codeSugar ? (
                <CodeBlock
                  label="The sugar you'll meet: recognize it, then read the real form below"
                  code={concept.codeSugar}
                  runnable={false}
                />
              ) : null}
              <CodeBlock
                label={concept.purpose}
                code={concept.code}
                onPlayground={onPlayground}
              />
              {concept.codeNoSugar ? (
                <CodeBlock
                  label="The same machine, no sugar"
                  code={concept.codeNoSugar}
                  onPlayground={onPlayground}
                />
              ) : null}
              {concept.table ? (
                <div className="scrollbar-auto-hide mt-3 overflow-x-auto rounded-md border border-line bg-card2">
                  <table className="w-full min-w-[620px] border-collapse text-left text-[12px] leading-[1.6]">
                    <thead>
                      <tr className="border-b border-line">
                        {concept.table.columns.map(function (column) {
                          return (
                            <th key={column} className="px-3 py-2.5 font-semibold text-paper">
                              <Prose text={column} />
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {concept.table.rows.map(function (row) {
                        return (
                          <tr key={row[0]} className="border-b border-line last:border-b-0">
                            {row.map(function (cell, cellIndex) {
                              return (
                                <td
                                  key={cellIndex}
                                  className={
                                    "px-3 py-2.5 align-top " +
                                    (cellIndex === 0 ? "font-medium text-paper" : "text-paper/80")
                                  }
                                >
                                  <Prose text={cell} />
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : null}
              {concept.diagram ? <MemoryDiagram kind={concept.diagram} /> : null}
              {concept.check ? (
                <div className="mt-2">
                  <Quiz
                    items={[concept.check]}
                    id={"lesson-" + lessonId + "-concept-" + concept.heading}
                    label="Quick check"
                    onAnswer={function (item, correct) {
                      if (!correct) {
                        scheduleWrongAnswer(
                          lessonId,
                          "lesson-" + lessonId + "-concept-" + concept.heading,
                          item
                        );
                      }
                    }}
                  />
                </div>
              ) : null}
            </div>
  );
}

export default function Concepts({ concepts, lessonId, onPlayground }) {
  return (
    <div className="space-y-4">
      {concepts.map(function (concept, index) {
        return (
          <ConceptStep
            key={concept.heading}
            concept={concept}
            index={index}
            total={concepts.length}
            lessonId={lessonId}
            onPlayground={onPlayground}
          />
        );
      })}
    </div>
  );
}
