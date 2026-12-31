import { useEffect, useLayoutEffect, useRef } from "react";
import { LESSONS } from "../data/lessons.js";
import { countDone } from "../lib/progress.js";
import { canRestore, readReadingStorage, writeReadingStorage } from "../lib/readingPosition.js";
import LessonCard from "./LessonCard.jsx";
import { PageHeader, ProgressBar } from "./PageHeader.jsx";

const LESSON_PATH = /^\/lesson\/(\d+)$/;

export default function Lessons({ route, progress, onPlayground, onNavigate }) {
  // The open card IS the route's lesson: collapse and expand happen in the
  // same commit as the navigation, not in a follow-up effect.
  const lessonId = route.path === "/lesson" && route.param ? Number(route.param) : null;
  const pendingRef = useRef(null);

  // Remember where the target card sat on screen before the layout change
  // (list click, Next/Previous), so the scroll can continue from there.
  function rememberTarget(id) {
    const node = document.getElementById("lesson-" + id);
    pendingRef.current = node ? { id, top: node.getBoundingClientRect().top } : null;
  }

  // LessonCard navigates with onNavigate(path) for Next/Previous.
  function navigate(path) {
    const match = LESSON_PATH.exec(path);
    if (match) rememberTarget(Number(match[1]));
    onNavigate(path);
  }

  // Runs after the collapse/expand commit but BEFORE paint, so the layout
  // swap and the scroll never fight:
  //   - a saved reading spot restores instantly (a reload lands there with
  //     no flash of the top and no animation),
  //   - a card the reader could see keeps its on-screen spot through the
  //     swap, then glides the remaining distance to the top (short),
  //   - any other jump (sidebar, palette) scrolls smoothly from where the
  //     reader is.
  useLayoutEffect(
    function () {
      if (lessonId === null) {
        pendingRef.current = null;
        return;
      }
      const routePath = "/lesson/" + lessonId;
      const stored = canRestore() ? readReadingStorage(window.localStorage) : null;
      const restoredId =
        stored && stored.path === routePath && stored.anchorId ? stored.anchorId : null;
      const anchorId = restoredId || "lesson-" + lessonId;
      const pending = pendingRef.current;
      pendingRef.current = null;
      const node = document.getElementById(anchorId);
      if (!node) return;

      if (restoredId) {
        node.scrollIntoView({ behavior: "auto", block: "start" });
        return;
      }

      if (pending && pending.id === lessonId) {
        // Keep the target at the screen position the reader just saw it in.
        const absTop = node.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: Math.max(0, absTop - pending.top), behavior: "auto" });
      }
      // Glide only short distances; a far jump (Previous from the bottom of a
      // long lesson, a sidebar jump) snaps in this same pre-paint frame like
      // a page turn instead of rewinding the whole document on screen.
      const remaining = Math.abs(node.getBoundingClientRect().top);
      if (remaining < 1) return;
      const snapDistance = (window.innerHeight || 800) * 2;
      node.scrollIntoView({
        behavior: remaining > snapDistance ? "auto" : "smooth",
        block: "start",
      });
    },
    [lessonId]
  );

  // While reading, remember the topmost visible section so a reload can
  // restore it. Saves only when the anchor changes, throttled via rAF.
  useEffect(
    function () {
      if (lessonId === null) return undefined;
      let frame = 0;
      let lastAnchor = null;
      function onScroll() {
        if (frame) return;
        frame = window.requestAnimationFrame(function () {
          frame = 0;
          const nodes = document.querySelectorAll("[data-reading-anchor]");
          let current = null;
          for (let i = 0; i < nodes.length; i += 1) {
            if (nodes[i].getBoundingClientRect().top <= 96) current = nodes[i].id;
          }
          if (current && current !== lastAnchor) {
            lastAnchor = current;
            writeReadingStorage(window.localStorage, {
              path: "/lesson/" + lessonId,
              anchorId: current,
            });
          }
        });
      }
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      return function () {
        if (frame) window.cancelAnimationFrame(frame);
        window.removeEventListener("scroll", onScroll);
      };
    },
    [lessonId]
  );

  const ids = LESSONS.map(function (lesson) {
    return lesson.id;
  });
  const done = countDone(progress.completed, ids);

  function toggle(lesson) {
    if (lessonId === lesson.id) {
      onNavigate("/lessons");
      return;
    }
    rememberTarget(lesson.id);
    onNavigate("/lesson/" + lesson.id);
  }

  return (
    <div>
      <PageHeader
        eyebrow={"Section 02 — " + LESSONS.length + " lessons"}
        title="Learn the real form"
        subtitle="One focused step at a time: predict the mystery, see the sugar, take one concept, answer its check, then move next. Cards marked tier 1 · hidden default cover allowed-but-explicit features — each carries a gotcha you must know."
        aside={
          <div className="w-full rounded-panel border border-line bg-card p-3 lg:w-[230px]">
            <div className="mb-2 flex items-center justify-between">
              <span className="mono text-[10px] uppercase tracking-[0.12em] text-muted">Completed</span>
              <span className="mono text-[10px]">
                {done} / {LESSONS.length}
              </span>
            </div>
            <ProgressBar value={done} total={LESSONS.length} label="Lessons completed" />
            <div className="mono mt-2 text-[10px] text-muted/70">
              {done === LESSONS.length ? "All lessons complete" : "Open a lesson, then move step by step"}
            </div>
          </div>
        }
      />

      <div className="space-y-3">
        {LESSONS.map(function (lesson, index) {
          return (
            <LessonCard
              key={lesson.id}
              lesson={lesson}
              expanded={lessonId === lesson.id}
              onToggle={function () {
                toggle(lesson);
              }}
              progress={progress}
              onPlayground={onPlayground}
              onNavigate={navigate}
              isFirst={index === 0}
              isLast={index === LESSONS.length - 1}
            />
          );
        })}
      </div>

      <div className="mt-6 rounded-panel border border-dashed border-line bg-card2 px-4 py-3">
        <p className="mono text-[11px] leading-[1.6] text-muted">
          Every code sample on this page is run through the linter by the test suite. If a lesson ever
          grows a forbidden shortcut, the build fails before it ships.
        </p>
      </div>
    </div>
  );
}
