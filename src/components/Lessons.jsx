import { useEffect } from "react";
import { LESSONS } from "../data/lessons.js";
import { countDone } from "../lib/progress.js";
import LessonCard from "./LessonCard.jsx";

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
    <div className="flex h-full min-h-0 flex-col">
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
        completedCount={done}
        totalCount={LESSONS.length}
      />
    </div>
  );
}
