import { useCallback, useEffect, useId, useRef, useState } from "react";
import { claimModal, isModalOpen, trapTabKey } from "../lib/modalOwnership.js";
import { createPortal } from "react-dom";

// Memory diagrams are Mermaid flowcharts rendered to SVG by Pele.
// The CDN script is loaded once, only when a lesson step shows a diagram.
//
// Each kind carries a default title, caption and node labels that match
// the code names in its concept. A concept may override them with the
// optional diagramTitle / diagramCaption / diagramLabels fields, passed
// in as the title / caption / labels props, so the diagram stays
// self-contained beside the code it explains.
const PELE_CDN = "https://cdn.jsdelivr.net/npm/pele@1/dist/pele.global.js";
let peleLoadPromise = null;

function loadPele() {
  if (window.pele) return Promise.resolve(window.pele);
  if (!peleLoadPromise) {
    let ownPromise = null;
    ownPromise = new Promise(function (resolve, reject) {
      const script = document.createElement("script");
      script.src = PELE_CDN;
      script.async = true;
      const timer = window.setTimeout(function () {
        fail(new Error("Pele CDN timed out"));
      }, 8000);
      function fail(err) {
        window.clearTimeout(timer);
        // Never cache a rejection: the next attempt (Retry, or opening
        // the fullscreen view) must be free to load the CDN again. Only
        // clear the cache when it still holds this attempt, so a late
        // error or timeout from a superseded script cannot clobber a
        // newer in-flight load started by a retry.
        if (peleLoadPromise === ownPromise) peleLoadPromise = null;
        script.remove();
        reject(err);
      }
      script.onload = function () {
        window.clearTimeout(timer);
        if (window.pele) resolve(window.pele);
        else fail(new Error("Pele CDN loaded without window.pele"));
      };
      script.onerror = function () {
        fail(new Error("Pele CDN failed to load"));
      };
      document.head.appendChild(script);
    });
    peleLoadPromise = ownPromise;
  }
  return peleLoadPromise;
}

const DIAGRAMS = {
  value: {
    title: "Primitive copy: two independent boxes",
    caption: "b = a copied the value 5 into b's own box. Re-pointing b to 10 rewrites only b; a still holds 5.",
    labels: ["a holds 5", "b = a copies 5", "b = 10 changes only b"],
    source: `flowchart LR
  A["a = 5"] --> B["a holds 5"]
  C["b = a"] --> D["b holds its own 5"]
  D --> E["b = 10 changes only b"]`,
  },
  reference: {
    title: "Reference copy: two names, one object",
    caption: "alias = user copied the reference, not the object. Writing alias.name changes the one shared object, so user.name reads Changed too.",
    labels: ["user", "alias = user", "one shared object: name Changed"],
    source: `flowchart LR
  A["user"] --> C["one shared object<br/>name: Changed"]
  B["alias = user"] --> C`,
  },
  "reference-shell": {
    title: "Alias: two names, one shell",
    caption: "alias = original copied the reference, not the object. Renaming through alias changes the one shared shell, so original.name reads Grace too.",
    labels: ["original", "alias = original", "one shared object: name Grace, tags dev/js"],
    source: `flowchart LR
  A["original"] --> C["one shared shell<br/>name: Grace<br/>tags: dev, js"]
  B["alias = original"] --> C`,
  },
  scope: {
    title: "var stays in its function; a bare assignment leaks",
    caption: "var inside never leaves run(). The bare assignment leaked has no declaration, so it escapes to the global object as globalThis.leaked.",
    labels: ["function scope: var inside", "global object: leaked", "inside is not visible outside"],
    source: `flowchart TB
  subgraph Function["function run() scope"]
    A["var inside"]
  end
  subgraph Global["global object"]
    B["leaked"]
  end
  A -. "not visible outside" .-> Global`,
  },
  "global-leak": {
    title: "The typo lands on the global object",
    caption: "greeting was declared but never assigned. The typo greetign has no declaration anywhere, so the assignment creates it as a property of the global object.",
    labels: ["declared: greeting (undefined)", "global object: greetign", "greetign === globalThis.greetign"],
    source: `flowchart TB
  A["var greeting<br/>declared, never assigned: undefined"]
  subgraph Global["global object"]
    B["greetign<br/>the typo became a global property"]
  end
  C["greetign = {}<br/>no var anywhere"] --> B`,
  },
  closure: {
    title: "Closure: two doors, one shared count cell",
    caption: "makeCounter() returned two function objects, increment and reset. Each carries a closure reference to the same kept-alive environment, so both arrows land on the one count cell: increment() three times leaves count = 3, reset() writes count = 0 into that cell, and the next increment() reads it and writes count = 1. There are not two copies of count.",
    labels: ["increment(): function object, count = count + 1", "reset(): function object, count = 0", "one shared count binding cell: count = 3, then 0, then 1", "both closure references converge on the same cell, not two copies"],
    source: `flowchart LR
  subgraph Doors["two function objects: two doors"]
    INC["increment()<br/>function object<br/>count = count + 1"]
    RST["reset()<br/>function object<br/>count = 0"]
  end
  subgraph Env["makeCounter() environment, kept alive"]
    COUNT["one shared binding cell<br/>count = 3<br/>not copied into either function"]
  end
  INC -->|"closure / environment reference"| COUNT
  RST -->|"closure / environment reference"| COUNT
  COUNT --> SEQ["reset() writes count = 0<br/>then increment() reads it<br/>and writes count = 1"]`,
  },
  "iterator-state": {
    title: "Two iterators, two captured positions",
    caption: "Each makeIterator() call captures its own position binding. Calling a.next() three times moves only a's position; b still starts at 1.",
    labels: ["a: position = 3", "b: position = 1", "next() reads and writes the captured position"],
    source: `flowchart LR
  A["a.next() x3"] --> C["a's captured position = 3"]
  B["b.next() x1"] --> D["b's captured position = 1"]`,
  },
  "loop-var": {
    title: "One var i shared by every callback",
    caption: "The loop created three callbacks but only one i binding. By the time they are called the loop has left i at 3, so all three return 3.",
    labels: ["callback 1", "callback 2", "callback 3", "one var i binding: final value 3"],
    source: `flowchart LR
  A["callback 1"] --> D["one var i binding<br/>final value: 3"]
  B["callback 2"] --> D
  C["callback 3"] --> D`,
  },
  iife: {
    title: "IIFE: each callback captures its own capturedIndex",
    caption: "Each IIFE call creates a separate capturedIndex binding for one callback, so the three callbacks return 0, 1 and 2.",
    labels: ["callback 1: capturedIndex = 0", "callback 2: capturedIndex = 1", "callback 3: capturedIndex = 2"],
    source: `flowchart LR
  A["callback 1"] --> D["capturedIndex = 0"]
  B["callback 2"] --> E["capturedIndex = 1"]
  C["callback 3"] --> F["capturedIndex = 2"]`,
  },
  "event-loop": {
    title: "Timer callback waits for an empty stack",
    caption: "setTimeout registers the callback with the timer system. It queues as a task and runs on the stack only after the synchronous code finishes, so start and end print first.",
    labels: ["call stack: sync code runs", "timer system: waits for delay", "task queue: callback eligible", "call stack: callback runs"],
    source: `flowchart LR
  A["call stack<br/>sync code runs"] --> B["timer system<br/>waits for delay"]
  B --> C["task queue<br/>callback eligible"]
  C --> D["call stack<br/>callback runs"]`,
  },
  "proto-chain": {
    title: "Prototype chain: rex finds bark above itself",
    caption: "rex owns name, not bark. Lookup misses on rex, follows the prototype link to Dog.prototype, and finds the one shared bark function.",
    labels: ["rex: own name Rex", "Dog.prototype: bark", "Object.prototype", "null"],
    source: `flowchart LR
  A["rex<br/>own name: Rex"] --> B["Dog.prototype<br/>bark"]
  B --> C["Object.prototype"]
  C --> D["null"]`,
  },
  "shallow-copy": {
    title: "Shallow copy: new shell, shared tags branch",
    caption: "The copy has its own name, so renaming it leaves original.name as Ada. Both shells hold a reference to the same tags array, so pushing through the copy is visible in the original.",
    labels: ["original shell: name Ada", "shallow copy shell: name Alan", "shared tags array: dev, js, copy"],
    source: `flowchart TB
  subgraph Original["original shell"]
    A["name: Ada"]
    B["tags reference"]
  end
  subgraph Shallow["shallow copy: new shell"]
    C["name: Alan, disconnected"]
    D["tags reference"]
  end
  B --> E["shared tags array<br/>dev, js, copy"]
  D --> E`,
  },
  "deep-copy": {
    title: "Deep copy: nothing shared",
    caption: "deepCopy cloned the tags array as well as the shell. Pushing deep into the copy's tags cannot reach the original tags array.",
    labels: ["original: name Ada, tags dev", "deep copy: name Ada, tags dev/deep", "two separate tags arrays"],
    source: `flowchart TB
  subgraph Original["original"]
    A["name: Ada"]
    B["tags reference"]
  end
  subgraph Deep["deep copy: nothing shared"]
    C["name: Ada"]
    D["tags reference"]
  end
  B --> E["original tags array<br/>dev"]
  D --> F["cloned tags array<br/>dev, deep"]`,
  },
};

function PeleGraph({ diagram, caption, fill, onFailed, onMounted, retryKey }) {
  const containerRef = useRef(null);
  const onFailedRef = useRef(onFailed);
  onFailedRef.current = onFailed;
  const onMountedRef = useRef(onMounted);
  onMountedRef.current = onMounted;

  useEffect(
    function () {
      if (!diagram || !containerRef.current) return undefined;
      let cancelled = false;
      containerRef.current.innerHTML = "";
      function failed() {
        if (!cancelled && onFailedRef.current) onFailedRef.current();
      }
      function mounted() {
        if (!cancelled && onMountedRef.current) onMountedRef.current();
      }
      loadPele()
        .then(function (pele) {
          if (cancelled || !containerRef.current) return undefined;
          // A mount that throws (bad source, renderer bug) is a load
          // failure like any other: show the fallback with Retry
          // instead of an unhandled rejection and an empty box.
          let result;
          try {
            result = pele.mount(containerRef.current, diagram.source);
          } catch (err) {
            failed();
            return undefined;
          }
          if (result && typeof result.then === "function") {
            return result.then(mounted, failed);
          }
          mounted();
          return undefined;
        })
        .catch(failed);
      return function () {
        cancelled = true;
      };
    },
    [diagram, retryKey]
  );

  return (
    <div className="mt-3 overflow-hidden bg-card">
      <div
        ref={containerRef}
        className={
          fill
            ? "pele [&_svg]:h-auto [&_svg]:w-full"
            : "pele overflow-x-auto [&_svg]:mx-auto [&_svg]:max-w-full"
        }
        style={{
          "--pele-bg": "#17171a",
          "--pele-fg": "#f5f0e6",
          "--pele-muted": "#a8a29e",
          "--pele-line": "#ffc52c",
          "--pele-surface": "#1f1f23",
          "--pele-surface-alt": "#26262c",
          "--pele-border": "#3f3f46",
          "--pele-accent": "#ffc52c",
          "--pele-font": "ui-monospace, SFMono-Regular, Menlo, monospace",
          "--pele-radius": "6px",
        }}
        role="img"
        aria-label={caption}
      />
    </div>
  );
}

function DiagramFallback({ diagram, onRetry }) {
  return (
    <div className="mt-3">
      <p className="text-[13px] leading-[1.65] text-paper/80">
        The diagram renderer could not load. The Mermaid source is below.
      </p>
      <pre className="mono mt-2 overflow-x-auto whitespace-pre-wrap text-[11px] leading-[1.6] text-muted">
        {diagram.source}
      </pre>
      <button
        type="button"
        data-diagram-retry="true"
        className="btn mt-3 h-9 px-4"
        onClick={onRetry}
      >
        Retry diagram
      </button>
    </div>
  );
}

function DiagramLabels({ labels }) {
  if (!labels || labels.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] leading-[1.6] text-paper/70">
      {labels.map(function (label) {
        return <li key={label}>{label}</li>;
      })}
    </ul>
  );
}

export default function MemoryDiagram({ kind, title, caption, labels }) {
  const diagram = DIAGRAMS[kind];
  const [failedInline, setFailedInline] = useState(false);
  const [failedFullscreen, setFailedFullscreen] = useState(false);
  // Separate retry keys: retrying one view must not remount the other.
  const [inlineRetryKey, setInlineRetryKey] = useState(0);
  const [fullscreenRetryKey, setFullscreenRetryKey] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const zoomAreaRef = useRef(null);
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const figureRef = useRef(null);
  const openButtonRef = useRef(null);
  // Which view a Retry click is waiting on, so focus can be restored
  // to the diagram (or back to Retry) when the attempt settles.
  const pendingRetryRef = useRef(null);
  const titleId = useId();

  const diagramTitle = title || (diagram && diagram.title) || "Diagram";
  const diagramCaption = caption || (diagram && diagram.caption) || "";
  const diagramLabels = labels || (diagram && diagram.labels) || [];

  useEffect(
    function () {
      setFailedInline(false);
      setFailedFullscreen(false);
      setFullscreen(false);
      setZoom(1);
    },
    [kind]
  );

  useEffect(
    function () {
      if (!fullscreen) return undefined;
      const releaseModal = claimModal("diagram");
      const previouslyFocused = document.activeElement;
      if (closeRef.current) closeRef.current.focus();
      function onKeyDown(event) {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") event.preventDefault();
        if (event.key === "Escape") setFullscreen(false);
        if (event.key === "+" || event.key === "=") setZoom(function (value) { return Math.min(3, value + 0.25); });
        if (event.key === "-") setZoom(function (value) { return Math.max(0.5, value - 0.25); });
        if (event.key === "0") setZoom(1);
        trapTabKey(event, dialogRef.current, document.activeElement);
      }
      window.addEventListener("keydown", onKeyDown);
      return function () {
        window.removeEventListener("keydown", onKeyDown);
        releaseModal();
        if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
      };
    },
    [fullscreen]
  );

  useEffect(
    function () {
      if (!fullscreen || !zoomAreaRef.current) return undefined;
      const area = zoomAreaRef.current;
      function onWheel(event) {
        event.preventDefault();
        setZoom(function (value) {
          const next = value * Math.exp(-event.deltaY * 0.0015);
          return Math.min(3, Math.max(0.5, next));
        });
      }
      area.addEventListener("wheel", onWheel, { passive: false });
      return function () { area.removeEventListener("wheel", onWheel); };
    },
    [fullscreen]
  );

  const retryInline = useCallback(function () {
    pendingRetryRef.current = "inline";
    setFailedInline(false);
    setInlineRetryKey(function (value) { return value + 1; });
  }, []);
  const retryFullscreen = useCallback(function () {
    pendingRetryRef.current = "fullscreen";
    setFailedFullscreen(false);
    setFullscreenRetryKey(function (value) { return value + 1; });
  }, []);

  // Retry unmounts the clicked button. While the attempt runs, focus
  // sits on the diagram itself (open button inline, zoom area in
  // fullscreen); if it fails again, focus returns to the new Retry
  // button instead of dropping on the body.
  useEffect(
    function () {
      const pending = pendingRetryRef.current;
      if (!pending) return;
      if (pending === "fullscreen" && !fullscreen) {
        pendingRetryRef.current = null;
        return;
      }
      if (pending === "inline") {
        if (failedInline) {
          pendingRetryRef.current = null;
          const retry =
            figureRef.current &&
            figureRef.current.querySelector("[data-diagram-retry]");
          if (retry) retry.focus();
        } else if (openButtonRef.current) {
          openButtonRef.current.focus();
        }
      } else if (failedFullscreen) {
        pendingRetryRef.current = null;
        const retry =
          dialogRef.current &&
          dialogRef.current.querySelector("[data-diagram-retry]");
        if (retry) retry.focus();
      } else if (zoomAreaRef.current) {
        zoomAreaRef.current.focus();
      }
    },
    [failedInline, failedFullscreen, fullscreen, inlineRetryKey, fullscreenRetryKey]
  );

  if (!diagram) return null;

  return (
    <>
      <figure ref={figureRef} className="mt-3 overflow-hidden bg-card" aria-labelledby={titleId}>
        <h4 id={titleId} className="text-[14px] font-semibold leading-[1.4] text-paper">
          {diagramTitle}
        </h4>
        {failedInline ? (
          <DiagramFallback diagram={diagram} onRetry={retryInline} />
        ) : (
          <button
            ref={openButtonRef}
            type="button"
            onClick={function () {
              if (isModalOpen()) return;
              setFailedFullscreen(false);
              setZoom(1);
              setFullscreen(true);
            }}
            className="block w-full cursor-zoom-in text-left"
            aria-label={"Open diagram full screen: " + diagramTitle}
            title="Click to view full screen"
          >
            <PeleGraph
              diagram={diagram}
              caption={diagramCaption}
              retryKey={inlineRetryKey}
              onFailed={function () { setFailedInline(true); }}
              onMounted={function () {
                if (pendingRetryRef.current === "inline") {
                  pendingRetryRef.current = null;
                }
              }}
            />
          </button>
        )}
        <DiagramLabels labels={diagramLabels} />
        <figcaption className="mt-2 flex items-start justify-between gap-3 text-[13px] leading-[1.65] text-paper/80">
          <span>{diagramCaption}</span>
          <span className="mono shrink-0 text-[10px] uppercase tracking-wide text-muted">Click to enlarge</span>
        </figcaption>
      </figure>

      {fullscreen
        ? createPortal(
            <div
              ref={dialogRef}
              className="safe-dialog-x fixed inset-0 z-[80] flex flex-col bg-ink"
              style={{
                paddingTop: "calc(1rem + env(safe-area-inset-top, 0px))",
                paddingBottom: "calc(1rem + env(safe-area-inset-bottom, 0px))",
              }}
              role="dialog"
              aria-modal="true"
              aria-label={"Diagram full screen: " + diagramTitle}
            >
              <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[16px] font-semibold leading-[1.35] text-paper">{diagramTitle}</div>
                  <div className="mono mt-1 text-[11px] uppercase tracking-[0.14em] text-muted">
                    {Math.round(zoom * 100)}% · Scroll to zoom · 0 resets
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" className="btn h-9 px-3 text-[12px]" onClick={function () { setZoom(function (value) { return Math.max(0.5, value - 0.25); }); }} aria-label="Zoom out">−</button>
                  <button type="button" className="btn h-9 px-3 text-[12px]" onClick={function () { setZoom(1); }}>Reset</button>
                  <button type="button" className="btn h-9 px-3 text-[12px]" onClick={function () { setZoom(function (value) { return Math.min(3, value + 0.25); }); }} aria-label="Zoom in">+</button>
                  <button ref={closeRef} type="button" className="btn btn-accent h-9 px-3 text-[12px]" onClick={function () { setFullscreen(false); }}>Close</button>
                </div>
              </div>
              <div
                ref={zoomAreaRef}
                tabIndex={0}
                role="region"
                aria-label="Diagram zoom area. Scroll or use plus and minus keys to zoom, 0 resets."
                onClick={function (event) {
                  // Clicking the zoom area must keep focus inside the
                  // dialog, on the area itself, so keyboard zoom and
                  // the Tab cycle continue from here.
                  event.currentTarget.focus();
                }}
                className="scrollbar-auto-hide flex min-h-0 flex-1 cursor-zoom-in overflow-auto bg-card p-4"
              >
                <div
                  className="m-auto shrink-0"
                  style={{
                    // Real layout zoom: the box itself grows, so the
                    // scroll extent grows with it and nothing clips.
                    width: zoom === 1 ? "min(1100px, 100%)" : Math.round(zoom * 100) + "%",
                    maxWidth: zoom === 1 ? "1100px" : "none",
                  }}
                >
                  {failedFullscreen ? (
                    <DiagramFallback diagram={diagram} onRetry={retryFullscreen} />
                  ) : (
                    <PeleGraph
                      diagram={diagram}
                      caption={diagramCaption}
                      fill
                      retryKey={fullscreenRetryKey}
                      onFailed={function () { setFailedFullscreen(true); }}
                      onMounted={function () {
                        if (pendingRetryRef.current === "fullscreen") {
                          pendingRetryRef.current = null;
                        }
                      }}
                    />
                  )}
                </div>
              </div>
              <DiagramLabels labels={diagramLabels} />
              <p className="mt-2 shrink-0 text-[13px] leading-[1.65] text-paper/80">{diagramCaption}</p>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
