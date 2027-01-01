import { useEffect, useState } from "react";
import Cheatsheet from "./components/Cheatsheet.jsx";
import Footer from "./components/Footer.jsx";
import Lab from "./components/Lab.jsx";
import Lessons from "./components/Lessons.jsx";
import MobileNav from "./components/MobileNav.jsx";
import Overview from "./components/Overview.jsx";
import Playground from "./components/Playground.jsx";
import Project from "./components/Project.jsx";
import Rules from "./components/Rules.jsx";
import SearchPalette from "./components/SearchPalette.jsx";
import Sidebar from "./components/Sidebar.jsx";
import { getLesson } from "./data/lessons.js";
import { navigate, routeKey, useRoute } from "./lib/router.js";
import { readUnderlinePref, writeUnderlinePref } from "./lib/codeAid.js";
import { clearLearningLoop } from "./lib/learningLoop.js";
import { clearQuizStorage, QUIZ_RESET_EVENT } from "./lib/quizStorage.js";
import { clearReadingStorage } from "./lib/readingPosition.js";
import { clearExerciseCheckStorage } from "./lib/exerciseCheckStorage.js";
import { useProgress } from "./lib/useProgress.js";
import { isModalOpen } from "./lib/modalOwnership.js";

const TITLES = {
  "/": "Learn JS, JavaScript Without the Magic",
  "/rules": "Rules · Learn JS",
  "/lessons": "Lessons · Learn JS",
  "/cheatsheet": "Cheatsheet · Learn JS",
  "/project": "Final project · Learn JS",
  "/lab": "De-sugar Lab · Learn JS",
  "/playground": "Playground · Learn JS",
};

function isTyping(target) {
  if (!target) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable === true
  );
}

export default function App() {
  const route = useRoute();
  const progress = useProgress();
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [request, setRequest] = useState(null);
  const [underlineCaps, setUnderlineCaps] = useState(function () {
    if (typeof window === "undefined") return false;
    return readUnderlinePref(window.localStorage);
  });

  useEffect(
    function () {
      if (typeof window === "undefined") return;
      writeUnderlinePref(window.localStorage, underlineCaps);
    },
    [underlineCaps]
  );

  const key = routeKey(route);

  useEffect(
    function () {
      setMenuOpen(false);
    },
    [route.path, route.param]
  );

  useEffect(
    function () {
      // A lesson route owns its own scroll: Lessons.jsx scrolls smoothly to
      // the lesson card or saved reading anchor FROM the current position.
      // Resetting to top here first is what made that scroll start at 0.
      const lessonRoute = route.path === "/lesson" && route.param;
      if (lessonRoute) {
        const lesson = getLesson(route.param);
        document.title = lesson ? lesson.title + " · Learn JS" : "Lesson · Learn JS";
      } else {
        window.scrollTo({ top: 0, behavior: "auto" });
        document.title = TITLES[route.path] || TITLES["/"];
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key]
  );

  useEffect(function () {
    function onKeyDown(event) {
      // A dialog other than the palette owns the keyboard: Ctrl+K and
      // slash must not stack search above it.
      if (isModalOpen("search")) return;
      if ((event.ctrlKey || event.metaKey) && (event.key === "k" || event.key === "K")) {
        event.preventDefault();
        setPaletteOpen(function (value) {
          return !value;
        });
        return;
      }
      if (event.key === "/" && !isTyping(event.target)) {
        event.preventDefault();
        setPaletteOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return function () {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  function openInPlayground(code, label, checkLessonId) {
    setRequest({ code, label, checkLessonId: checkLessonId || null, at: Date.now() });
    navigate("/playground");
  }

  function resetAll() {
    progress.reset();
    if (typeof window !== "undefined") {
      clearQuizStorage(window.localStorage);
      clearLearningLoop(window.localStorage);
      window.localStorage.removeItem("learnjs.lesson-step.v1");
      clearReadingStorage(window.localStorage);
      clearExerciseCheckStorage(window.localStorage);
      window.dispatchEvent(new Event(QUIZ_RESET_EVENT));
    }
  }

  function focusMain() {
    const main = document.getElementById("main");
    if (main) main.focus();
  }

  function page() {
    if (route.path === "/rules") {
      return <Rules onPlayground={openInPlayground} />;
    }
    if (route.path === "/lessons" || route.path === "/lesson") {
      return (
        <Lessons
          route={route}
          progress={progress}
          onPlayground={openInPlayground}
          onNavigate={navigate}
        />
      );
    }
    if (route.path === "/cheatsheet") {
      return <Cheatsheet onPlayground={openInPlayground} />;
    }
    if (route.path === "/lab") {
      return <Lab onPlayground={openInPlayground} />;
    }
    if (route.path === "/project") {
      return <Project progress={progress} onPlayground={openInPlayground} />;
    }
    if (route.path === "/playground") {
      return <Playground route={route} request={request} />;
    }
    return <Overview progress={progress} />;
  }

  return (
    <div
      className={
        "app-shell min-h-dvh bg-ink text-paper antialiased" +
        (underlineCaps ? " read-upper" : "") +
        (route.path === "/lesson" || route.path === "/lessons" ? " h-dvh overflow-hidden" : "")
      }
    >
      <button
        type="button"
        onClick={focusMain}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded focus:bg-accent focus:px-3 focus:py-2 focus:text-[12px] focus:font-semibold focus:text-black"
      >
        Skip to content
      </button>

      <Sidebar
        route={route}
        progress={progress}
        onOpenPalette={function () {
          setPaletteOpen(true);
        }}
        onResetAll={resetAll}
        underlineCaps={underlineCaps}
        onToggleUnderlineCaps={function () {
          setUnderlineCaps(function (value) {
            return !value;
          });
        }}
      />

      <MobileNav
        open={menuOpen}
        onOpen={function () {
          setMenuOpen(true);
        }}
        onClose={function () {
          setMenuOpen(false);
        }}
        route={route}
        progress={progress}
        onOpenPalette={function () {
          setPaletteOpen(true);
        }}
        underlineCaps={underlineCaps}
        onToggleUnderlineCaps={function () {
          setUnderlineCaps(function (value) {
            return !value;
          });
        }}
      />

      <div className={"lg:ml-[280px]" + (route.path === "/lesson" || route.path === "/lessons" ? " h-[calc(100dvh-2.75rem-env(safe-area-inset-top,0px))] lg:h-dvh" : "")}>
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto h-full max-w-[980px] px-0 py-1.5 focus:outline-none sm:px-4 sm:py-6 lg:px-10 lg:py-12"
        >
          {page()}
          {route.path === "/" ? <Footer /> : null}
        </main>
      </div>

      <SearchPalette
        open={paletteOpen}
        onClose={function () {
          setPaletteOpen(false);
        }}
        onNavigate={navigate}
      />
    </div>
  );
}
