import CodeBlock from "./CodeBlock.jsx";
import MemoryDiagram from "./MemoryDiagram.jsx";
import { Prose } from "../lib/proseCode.jsx";
import { scheduleWrongAnswer } from "./LearningLoop.jsx";
import Quiz from "./Quiz.jsx";

// The migrated lesson body: numbered concept segments, one idea each.
// A segment is heading -> short text -> purpose-labelled snippet, plus an
// optional memory sketch and an optional inline check question.
// Presentation: decisive type scale, prose at a 65ch measure on the shared
// inset, code wider. A sugar/real pair sits side by side on desktop and
// stacks on mobile, with a caption naming the relationship.
export function ConceptStep({ concept, index, total, lessonId, onPlayground }) {
  const sugarCode = concept.codeSugar || (concept.codeNoSugar ? concept.code : null);
  const realCode = concept.codeNoSugar || (concept.codeSugar ? concept.code : null);
  const hasPair = Boolean(sugarCode && realCode);
  const mapping = Array.isArray(concept.sugarMap || concept.mapping) ? concept.sugarMap || concept.mapping : null;

  return (
    <div id={"lesson-" + lessonId + "-concept-" + (index + 1)} data-reading-anchor>
      <div className="eyebrow mb-3">
        Concept {index + 1} of {total}
      </div>
      <h3 className="max-w-[32ch] text-[20px] font-semibold leading-[1.3] tracking-[-0.01em] text-paper sm:text-[22px]">
        <Prose text={concept.heading} />
      </h3>
      <p className="lesson-prose mt-3">
        <Prose text={concept.text} />
      </p>

      {hasPair ? (
        <figure className="mt-5">
          {concept.purpose ? (
            <p className="purpose-line mb-3">
              <strong>Look for:</strong> {concept.purpose}
            </p>
          ) : null}
          <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
            <CodeBlock kindLabel="Sugar" code={sugarCode} runnable={false} minimal />
            <CodeBlock
              kindLabel="Real form"
              code={realCode}
              onPlayground={onPlayground}
              minimal
            />
          </div>
          <figcaption className="lesson-prose-sm mt-3 text-muted">
            {concept.sugarCaption ||
              "Same machine, two spellings. Read the sugar first, then check each line against the real form it stands for."}
          </figcaption>
          {mapping && mapping.length > 0 ? (
            <div className="mt-5">
              <h4 className="eyebrow mb-1">Line by line: sugar to real form</h4>
              <div className="space-y-2">
              {mapping.map(function (row, rowIndex) {
                return (
                  <div
                    key={rowIndex}
                    className="grid gap-1 border-t border-line pt-2 sm:grid-cols-[1fr_auto_1fr] sm:items-baseline sm:gap-3"
                  >
                    <span className="mono text-[12px] leading-[1.6] text-paper/85">
                      <span className="eyebrow mr-2 sm:hidden">Sugar</span>
                      {row.sugar}
                    </span>
                    <span aria-hidden="true" className="hidden text-muted sm:inline">
                      →
                    </span>
                    <span className="mono text-[12px] leading-[1.6] text-paper/85">
                      <span className="eyebrow mr-2 sm:hidden">Real form</span>
                      {row.real}
                      {row.note ? (
                        <span className="mt-0.5 block font-sans text-[13px] leading-[1.6] text-muted">
                          {row.note}
                        </span>
                      ) : null}
                    </span>
                  </div>
                );
              })}
              </div>
            </div>
          ) : null}
        </figure>
      ) : (
        <div className="mt-5">
          <CodeBlock
            kindLabel="Example"
            purpose={concept.purpose}
            code={concept.code}
            onPlayground={onPlayground}
            minimal
          />
          {concept.codeFocus ? (
            <p className="lesson-prose-sm mt-2 text-muted">
              Focus on lines {concept.codeFocus.start} to {concept.codeFocus.end}: {concept.codeFocus.label}. The rest is repeated setup so the snippet runs on its own.
            </p>
          ) : null}
        </div>
      )}

      {concept.table ? (
        <div className="mt-6">
          <table className="compare-table w-full border-collapse text-left text-[13px] leading-[1.65]">
            <caption>
              {concept.table.caption ||
                "Comparing " +
                  concept.table.columns
                    .slice(1)
                    .map(function (column) {
                      return column.replace(/`/g, "");
                    })
                    .join(" with ") +
                  ", row by row."}
            </caption>
            <thead>
              <tr className="border-b border-line">
                {concept.table.columns.map(function (column) {
                  return (
                    <th key={column} scope="col" className="py-2.5 pr-4 font-semibold text-paper">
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
                      const label = concept.table.columns[cellIndex].replace(/`/g, "");
                      if (cellIndex === 0) {
                        return (
                          <th
                            key={cellIndex}
                            scope="row"
                            className="py-2.5 pr-4 align-top font-medium text-paper"
                          >
                            <Prose text={cell} />
                          </th>
                        );
                      }
                      return (
                        <td
                          key={cellIndex}
                          data-label={label}
                          className="py-2.5 pr-4 align-top text-paper/80"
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

      {concept.diagram ? <MemoryDiagram kind={concept.diagram} title={concept.diagramTitle} caption={concept.diagramCaption} labels={concept.diagramLabels} /> : null}

      {concept.check ? (
        <div className="mt-8">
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

