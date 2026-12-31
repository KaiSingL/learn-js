import { useEffect, useRef, useState } from "react";

// Memory diagrams are Mermaid flowcharts rendered to SVG by Pele.
// The CDN script is loaded once, only when a lesson step shows a diagram.
const PELE_CDN = "https://cdn.jsdelivr.net/npm/pele@1/dist/pele.global.js";
let peleLoadPromise = null;

function loadPele() {
  if (window.pele) return Promise.resolve(window.pele);
  if (!peleLoadPromise) {
    peleLoadPromise = new Promise(function (resolve, reject) {
      const script = document.createElement("script");
      script.src = PELE_CDN;
      script.async = true;
      script.onload = function () {
        resolve(window.pele);
      };
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
  return peleLoadPromise;
}

const DIAGRAMS = {
  value: {
    caption: "Assignment copied the primitive value. Re-pointing b never touches a.",
    source: `flowchart LR
  A["a = 1"] --> B["a holds 1"]
  C["b = a"] --> D["b holds its own 1"]
  D --> E["b = 2 changes only b"]`,
  },
  reference: {
    caption: "Assignment copied the reference. Both names reach the same object.",
    source: `flowchart LR
  A["original"] --> C["one shared object<br/>tags: dev, js"]
  B["alias = original"] --> C`,
  },
  scope: {
    caption: "var stays in its function. A loose assignment leaks to the global object.",
    source: `flowchart TB
  subgraph Function["function scope"]
    A["var inside"]
  end
  subgraph Global["global object"]
    B["leaked assignment"]
  end
  A -. "not visible outside" .-> Global`,
  },
  closure: {
    caption: "The returned function keeps its captured binding reachable.",
    source: `flowchart LR
  A["makeCounter()"] --> B["returned counter function"]
  B --> C["captured count binding"]
  C --> D["count survives between calls"]`,
  },
  "loop-var": {
    caption: "One var binding is shared by every callback. The loop leaves it at 3.",
    source: `flowchart LR
  A["callback 1"] --> D["one var i binding<br/>final value: 3"]
  B["callback 2"] --> D
  C["callback 3"] --> D`,
  },
  iife: {
    caption: "Each IIFE call creates a separate capturedIndex binding for one callback.",
    source: `flowchart LR
  A["callback 1"] --> D["capturedIndex = 0"]
  B["callback 2"] --> E["capturedIndex = 1"]
  C["callback 3"] --> F["capturedIndex = 2"]`,
  },
  "event-loop": {
    caption: "The timer callback waits outside the stack, queues as a task, then runs on the stack.",
    source: `flowchart LR
  A["call stack<br/>sync code runs"] --> B["timer system<br/>waits for delay"]
  B --> C["task queue<br/>callback eligible"]
  C --> D["call stack<br/>callback runs"]`,
  },
  "proto-chain": {
    caption: "The instance owns its data. Methods are found through prototype links.",
    source: `flowchart LR
  A["dog instance<br/>name"] --> B["Dog.prototype<br/>bark"]
  B --> C["Object.prototype"]
  C --> D["null"]`,
  },
  "shallow-copy": {
    caption: "Two shells, one shared nested array. Changing name affects one shell; pushing to tags is visible through both.",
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
    caption: "Every nested branch is cloned, so mutation in the copy cannot reach the original.",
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

export default function MemoryDiagram({ kind }) {
  const diagram = DIAGRAMS[kind];
  const containerRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(
    function () {
      if (!diagram || !containerRef.current) return undefined;
      let cancelled = false;
      loadPele()
        .then(function (pele) {
          if (!cancelled && containerRef.current) {
            pele.mount(containerRef.current, diagram.source);
          }
        })
        .catch(function () {
          if (!cancelled) setFailed(true);
        });
      return function () {
        cancelled = true;
      };
    },
    [diagram]
  );

  if (!diagram) return null;

  return (
    <figure className="mt-3 overflow-hidden rounded-md border border-line bg-card2 px-3 py-3">
      <div
        ref={containerRef}
        className="pele overflow-x-auto [&_svg]:mx-auto [&_svg]:max-w-full"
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
        aria-label={diagram.caption}
      />
      {failed ? (
        <pre className="mono overflow-x-auto whitespace-pre-wrap text-[11px] leading-[1.6] text-muted">
          {diagram.source}
        </pre>
      ) : null}
      <figcaption className="mono mt-2 text-[10px] leading-[1.5] text-muted">
        {diagram.caption}
      </figcaption>
    </figure>
  );
}
