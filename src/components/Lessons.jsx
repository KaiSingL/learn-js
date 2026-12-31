import { useEffect } from "react";
import { LESSONS } from "../data/lessons.js";
import { countDone } from "../lib/progress.js";
import LessonCard from "./LessonCard.jsx";
import { ProgressBar } from "./PageHeader.jsx";

// One lesson per page. Switching lessons belongs to the desktop sidebar and
// the mobile menu, so the reading surface never carries all 16 cards.
export default function Lessons({ route, progress, onPlayground, onNavigate }) {
  const requestedId = route.path === "/lesson" && route.param ? Number(route.param) : null;
  const requested = LESSONS.find(function (lesson) {
    return lesson.id === requestedId;
  });
  const firstIncomplete = LESSONS.find(function (lesson) {
    return !progress.isDone(lesson.id);
  });
  const lesson = requested || firstIncomplete || LESSONS[0];
  const index = LESSONS.indexOf(lesson);
  const done = countDone(
    progress.completed,
    LESSONS.map(function (item) {
      return item.id;
    })
  );

  useEffect(
    function () {
      if (!requested) onNavigate("/lesson/" + lesson.id);
    },
    [requested, lesson.id, onNavigate]
  );

  useEffect(
    function () {
      window.scrollTo({ top: 0, behavior: "auto" });
    },
    [lesson.id]
  );

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 rounded-panel border border-line bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mono text-[10px] uppercase tracking-[0.14em] text-muted">
            Lesson {lesson.id} of {LESSONS.length}
          </div>
          <p className="mt-1 text-[12.5px] leading-[1.6] text-muted">
            <span className="hidden lg:inline">Use the side panel to switch lessons.</span>
            <span className="lg:hidden">Use the menu to switch lessons.</span>{" "}
            One focused step at a time.
          </p>
        </div>
        <div className="w-full sm:w-[220px]">
          <div className="mb-2 flex items-center justify-between">
            <span className="mono text-[10px] uppercase tracking-[0.12em] text-muted">Completed</span>
            <span className="mono text-[10px]">
              {done} / {LESSONS.length}
            </span>
          </div>
          <ProgressBar value={done} total={LESSONS.length} label="Lessons completed" />
        </div>
      </div>

      <LessonCard
        key={lesson.id}
        lesson={lesson}
        expanded={true}
        onToggle={function () {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        progress={progress}
        onPlayground={onPlayground}
        onNavigate={onNavigate}
        isFirst={index === 0}
        isLast={index === LESSONS.length - 1}
      />
    </div>
  );
}
