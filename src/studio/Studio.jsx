import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, Check, ChevronDown, Columns3, Download, FileDown, FileUp, Save, TriangleAlert, Undo2, X } from "lucide-react";
import { LESSONS } from "../data/lessons.js";
import { MYSTERIES } from "../data/mysteries.js";
import { getExerciseCheck } from "../lib/exerciseChecks.js";
import { STEP_TYPES, blockingProblems, computeVerdict, emptyGraph, migrateGraph, parseConceptId, teachingChecks } from "./model.js";
import { TEACHING_SEED } from "./teachingSeed.js";
import { rewriteConceptBlock, roundTrip, scanLessons, getConceptBlock } from "./serialize.js";
import Canvas from "./Canvas.jsx";
import Outline from "./Outline.jsx";
import Inspector from "./Inspector.jsx";
import ChecksPanel from "./ChecksPanel.jsx";
import studioIcon from "./icon.png";

const NODE_W = 216;
const NODE_H = 118;
const AUTO_X_GAP = 330;
const AUTO_Y_GAP = 152;

function initialGraph() {
  // Graph v2: v1 concept nodes/edges plus curated teaching references.
  return emptyGraph(TEACHING_SEED);
}

function initialDoc() {
  const items = {};
  const origById = {};
  LESSONS.forEach(function (lesson) {
    lesson.concepts.forEach(function (concept, i) {
      const id = "L" + lesson.id + ":" + i;
      items[id] = {
        heading: concept.heading,
        text: concept.text,
        purpose: concept.purpose,
        code: concept.code,
        hasCheck: Boolean(concept.check),
        diagram: concept.diagram || null,
      };
      origById[id] = concept;
    });
  });
  const order = LESSONS.map(function (lesson) {
    return lesson.concepts.map(function (_, i) {
      return "L" + lesson.id + ":" + i;
    });
  });
  return { items: items, order: order, origById: origById, graph: initialGraph() };
}

export default function Studio() {
  const [doc, setDoc] = useState(initialDoc);
  const [history, setHistory] = useState([]);
  const docRef = useRef(doc);
  useEffect(function () {
    docRef.current = doc;
  }, [doc]);

  const [selection, setSelection] = useState(null); // {type:'node'|'edge', id|index}
  const [mode, setMode] = useState("select"); // 'select' | 'connect'
  const [status, setStatus] = useState("Loading concept graph…");
  const [source, setSource] = useState(null); // raw lessons.js text (dev server only)
  const [gate, setGate] = useState({ state: "pending" }); // pending | ok | failed | off
  const [panel, setPanel] = useState("checks"); // 'checks' | 'inspector'
  const [graphFile, setGraphFile] = useState(null);

  // ---- undo -----------------------------------------------------------------
  const updateDoc = useCallback(function (fn, undoable) {
    const prev = docRef.current;
    const next = fn(prev);
    docRef.current = next;
    if (undoable !== false) setHistory(function (h) { return h.slice(-49).concat([prev]); });
    setDoc(next);
  }, []);

  const undo = useCallback(function () {
    setHistory(function (h) {
      if (!h.length) return h;
      docRef.current = h[h.length - 1];
      setDoc(h[h.length - 1]);
      return h.slice(0, -1);
    });
  }, []);

  // ---- initial loads (graph sidecar + raw source for the live gate) ---------
  useEffect(function () {
    fetch("/concept-graph.json")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (g) {
        if (g && (g.version === 1 || g.version === 2)) {
          const migrated = migrateGraph(g, TEACHING_SEED);
          updateDoc(function (d) { return { ...d, graph: migrated }; }, false);
          setStatus(
            "Loaded concept-graph.json v" + g.version + (g.version === 1 ? " (migrated to v2 in memory)" : "") +
            ": " + migrated.edges.length + " recorded uses edges, " + Object.keys(migrated.nodes).length + " marked concepts, teaching refs for " +
            Object.keys(migrated.teaching.lessons).length + " lessons."
          );
        } else {
          setStatus("No concept-graph.json found, starting from an empty graph.");
        }
      })
      .catch(function () { setStatus("concept-graph.json not readable in this build, dev server recommended."); });
    // Vite's ?raw import returns the file text as a string, works in dev and
    // is inlined in the portable build. A plain fetch would get a wrapped module.
    import("../data/lessons.js?raw")
      .then(function (mod) {
        const text = mod.default;
        if (!text) {
          setGate({ state: "off" });
          return;
        }
        setSource(text);
        const result = roundTrip(text);
        setGate(result.ok ? { state: "ok" } : { state: "failed", problems: result.problems });
      })
      .catch(function () { setGate({ state: "off" }); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- derived ---------------------------------------------------------------
  const scan = useMemo(function () { return source ? scanLessons(source) : null; }, [source]);

  const displayLessons = useMemo(
    function () {
      return LESSONS.map(function (lesson, li) {
        return {
          ...lesson,
          concepts: doc.order[li].map(function (id) {
            const item = doc.items[id];
            const orig = doc.origById[id];
            return { ...orig, originId: id, heading: item.heading, text: item.text, purpose: item.purpose, code: item.code };
          }),
        };
      });
    },
    [doc.items, doc.order, doc.origById]
  );

  // Flat current order, keyed by the stable origin id.
  const flat = useMemo(
    function () {
      const out = [];
      doc.order.forEach(function (ids, li) {
        ids.forEach(function (id, ci) {
          out.push({
            id: id,
            lessonId: LESSONS[li].id,
            lessonPos: li,
            index: ci,
            order: out.length,
            heading: doc.items[id].heading,
          });
        });
      });
      return out;
    },
    [doc.order, doc.items]
  );

  const verdictOf = useCallback(
    function (id) {
      const entry = doc.graph.nodes[id];
      return computeVerdict(entry ? entry.newNames : [], doc.graph.overrides[id] || null);
    },
    [doc.graph]
  );

  // Whole-structure checks over the current (possibly rearranged) order:
  // concept uses edges, mystery payoff, exercise practise, coverage, quiz.
  const teaching = useMemo(
    function () {
      return teachingChecks(displayLessons, doc.graph, {
        mysteries: MYSTERIES,
        exerciseCheckLessonIds: LESSONS.filter(function (l) { return getExerciseCheck(l.id); }).map(function (l) { return l.id; }),
      });
    },
    [displayLessons, doc.graph]
  );

  const problems = useMemo(
    function () {
      function ofKind(kind) {
        return teaching.problems.filter(function (p) { return p.kind === kind; });
      }
      return {
        forward: ofKind("forward-ref").concat(ofKind("use-before-seed")),
        orphan: ofKind("orphan-name"),
        broken: ofKind("broken-edge"),
        quiz: ofKind("quiz-tag"),
        all: teaching.problems,
      };
    },
    [teaching]
  );

  const warningsByNode = useMemo(
    function () {
      const map = {};
      teaching.problems.forEach(function (p) {
        if (!p.nodeId) return;
        (map[p.nodeId] = map[p.nodeId] || []).push(p);
      });
      return map;
    },
    [teaching]
  );

  const posOf = useCallback(
    function (id) {
      const stored = doc.graph.layout.positions[id];
      if (stored) return stored;
      let lessonPos = 0;
      let index = 0;
      for (let li = 0; li < doc.order.length; li += 1) {
        const ci = doc.order[li].indexOf(id);
        if (ci !== -1) {
          lessonPos = li;
          index = ci;
          break;
        }
      }
      return { x: 60 + lessonPos * AUTO_X_GAP, y: 70 + index * AUTO_Y_GAP };
    },
    [doc.order, doc.graph.layout.positions]
  );

  const nodes = useMemo(
    function () {
      return flat.map(function (entry) {
        const pos = posOf(entry.id);
        return {
          ...entry,
          x: pos.x,
          y: pos.y,
          w: NODE_W,
          h: NODE_H,
          verdict: verdictOf(entry.id),
          touched: Boolean(warningsByNode[entry.id]),
        };
      });
    },
    [flat, posOf, verdictOf, warningsByNode]
  );

  const collapsedLessons = doc.graph.layout.collapsedLessons || [];

  const blocks = useMemo(
    function () {
      return LESSONS.map(function (lesson, li) {
        const members = nodes.filter(function (n) { return n.lessonPos === li; });
        const xs = members.map(function (n) { return n.x; });
        const ys = members.map(function (n) { return n.y; });
        const padX = 34;
        const headerH = 46;
        const padTop = headerH + 16;
        const padBottom = 30;
        return {
          lessonPos: li,
          lessonId: lesson.id,
          title: lesson.title,
          collapsed: collapsedLessons.indexOf(li) !== -1,
          x: Math.min.apply(null, xs) - padX,
          y: Math.min.apply(null, ys) - padTop,
          w: Math.max.apply(null, xs) + NODE_W + padX - (Math.min.apply(null, xs) - padX),
          h: Math.max.apply(null, ys) + NODE_H + padBottom - (Math.min.apply(null, ys) - padTop),
          headerH: headerH,
          counts: members.reduce(
            function (acc, n) {
              acc[n.verdict] += 1;
              return acc;
            },
            { unmarked: 0, ok: 0, consolidation: 0, heavy: 0, violation: 0 }
          ),
          total: members.length,
        };
      });
    },
    [nodes, collapsedLessons]
  );

  // ---- actions ---------------------------------------------------------------
  const updateField = useCallback(
    function (id, field, value) {
      updateDoc(function (d) {
        return { ...d, items: { ...d.items, [id]: { ...d.items[id], [field]: value } } };
      }, false);
    },
    [updateDoc]
  );

  const snapshot = useCallback(
    function () {
      updateDoc(function (d) { return d; }, true);
    },
    [updateDoc]
  );

  const setNewNames = useCallback(
    function (id, newNames) {
      updateDoc(function (d) {
        return { ...d, graph: { ...d.graph, nodes: { ...d.graph.nodes, [id]: { ...(d.graph.nodes[id] || {}), newNames: newNames } } } };
      });
    },
    [updateDoc]
  );

  const setOverride = useCallback(
    function (id, value) {
      updateDoc(function (d) {
        const overrides = { ...d.graph.overrides };
        if (value) overrides[id] = value;
        else delete overrides[id];
        return { ...d, graph: { ...d.graph, overrides: overrides } };
      });
    },
    [updateDoc]
  );

  const addEdge = useCallback(
    function (from, to) {
      if (from === to) {
        setStatus("A concept cannot use itself, pick a different teacher.");
        return;
      }
      updateDoc(function (d) {
        if (d.graph.edges.some(function (e) { return e.from === from && e.to === to; })) {
          setStatus("That edge already exists.");
          return d;
        }
        return { ...d, graph: { ...d.graph, edges: d.graph.edges.concat([{ from: from, to: to, names: [] }]) } };
      });
      setSelection({ type: "edge", index: -1 });
      setStatus("Edge created, select it to name what it uses.");
    },
    [updateDoc]
  );

  const updateEdge = useCallback(
    function (index, patch) {
      updateDoc(function (d) {
        const edges = d.graph.edges.map(function (e, i) { return i === index ? { ...e, ...patch } : e; });
        return { ...d, graph: { ...d.graph, edges: edges } };
      }, false);
    },
    [updateDoc]
  );

  const removeEdge = useCallback(
    function (index) {
      updateDoc(function (d) {
        return { ...d, graph: { ...d.graph, edges: d.graph.edges.filter(function (_, i) { return i !== index; }) } };
      });
      setSelection(null);
    },
    [updateDoc]
  );

  const setPosition = useCallback(
    function (id, x, y) {
      updateDoc(function (d) {
        return {
          ...d,
          graph: { ...d.graph, layout: { ...d.graph.layout, positions: { ...d.graph.layout.positions, [id]: { x: x, y: y } } } },
        };
      }, false);
    },
    [updateDoc]
  );

  const toggleLessonCollapse = useCallback(
    function (li) {
      updateDoc(function (d) {
        const list = (d.graph.layout.collapsedLessons || []).slice();
        const at = list.indexOf(li);
        if (at === -1) list.push(li);
        else list.splice(at, 1);
        return { ...d, graph: { ...d.graph, layout: { ...d.graph.layout, collapsedLessons: list } } };
      }, false);
    },
    [updateDoc]
  );

  const moveConcept = useCallback(
    function (id, toLessonPos, toIndex) {
      // Final-position semantics: after the move, the concept sits at
      // toIndex in lesson toLessonPos.
      updateDoc(function (d) {
        const order = d.order.map(function (ids) { return ids.slice(); });
        let fromLessonPos = -1;
        let fromIndex = -1;
        for (let li = 0; li < order.length; li += 1) {
          const ci = order[li].indexOf(id);
          if (ci !== -1) {
            fromLessonPos = li;
            fromIndex = ci;
            break;
          }
        }
        if (fromLessonPos === -1) return d;
        order[fromLessonPos].splice(fromIndex, 1);
        toIndex = Math.max(0, Math.min(toIndex, order[toLessonPos].length));
        order[toLessonPos].splice(toIndex, 0, id);
        return { ...d, order: order };
      });
    },
    [updateDoc]
  );

  const applyColumnLayout = useCallback(function () {
    updateDoc(function (d) {
      const positions = {};
      d.order.forEach(function (ids, li) {
        ids.forEach(function (id, ci) {
          positions[id] = { x: 60 + li * AUTO_X_GAP, y: 70 + ci * AUTO_Y_GAP };
        });
      });
      return { ...d, graph: { ...d.graph, layout: { ...d.graph.layout, positions: positions } } };
    });
    setStatus("Column layout applied, one lesson per column, teaching order top to bottom.");
  }, [updateDoc]);

  // ---- export ----------------------------------------------------------------
  const buildExport = useCallback(
    function () {
      return {
        version: 2,
        exportedAt: new Date().toISOString(),
        baseline: {
          lessons: LESSONS.map(function (lesson) {
            return {
              id: lesson.id,
              concepts: lesson.concepts.map(function (c) {
                return {
                  heading: c.heading,
                  text: c.text,
                  purpose: c.purpose,
                  code: c.code,
                  check: c.check ?? null,
                  diagram: c.diagram ?? null,
                };
              }),
            };
          }),
        },
        edited: {
          lessons: doc.order.map(function (ids, li) {
            return {
              id: LESSONS[li].id,
              concepts: ids.map(function (id) {
                const item = doc.items[id];
                const origin = parseConceptId(id);
                return {
                  origin: { lesson: origin.lessonId, index: origin.index },
                  heading: item.heading,
                  text: item.text,
                  purpose: item.purpose,
                  code: item.code,
                };
              }),
            };
          }),
        },
        graph: doc.graph,
      };
    },
    [doc]
  );

  const download = useCallback(function (name, data, type) {
    const blob = new Blob([data], { type: type || "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const exportMergeFile = useCallback(function () {
    const payload = buildExport();
    download("concept-studio-export.json", JSON.stringify(payload, null, 2));
    const moved = payload.edited.lessons.reduce(function (acc, l) {
      return acc + l.concepts.filter(function (c) { return c.origin.lesson !== l.id; }).length;
    }, 0);
    setStatus(
      "Exported concept-studio-export.json (" + flat.length + " concepts, " + moved + " moved). Run: npm run studio:merge concept-studio-export.json"
    );
  }, [buildExport, download, flat.length]);

  const loadGraphBackup = useCallback(function (file) {
    file
      .text()
      .then(function (text) {
        const g = JSON.parse(text);
        if (!g || (g.version !== 1 && g.version !== 2)) throw new Error("not a concept-graph.json backup");
        updateDoc(function (d) { return { ...d, graph: migrateGraph(g, TEACHING_SEED) }; });
        setStatus("Graph backup loaded" + (g.version === 1 ? " and migrated to v2." : "."));
      })
      .catch(function (err) {
        setStatus("Backup failed to load: " + err.message);
      });
  }, [updateDoc]);

  // ---- serialized preview for the inspector ----------------------------------
  const previewBlock = useCallback(
    function (id) {
      const item = doc.items[id];
      if (!scan) {
        return (
          "{\n" +
          '  heading: "' + item.heading + '",\n' +
          '  text: ' + JSON.stringify(item.text).length + " chars,\n" +
          '  purpose: "' + item.purpose + '",\n' +
          "  code: `" + item.code.split("\n").length + " lines`,\n" +
          "  …check and diagram carry over verbatim…\n}"
        );
      }
      const origin = parseConceptId(id);
      const li = scan.lessons.findIndex(function (l) { return l.id === origin.lessonId; });
      if (li === -1 || !scan.lessons[li].concepts[origin.index]) return "(concept not found in source)";
      const block = getConceptBlock(source, scan, li, origin.index);
      return rewriteConceptBlock(
        block,
        { heading: item.heading, text: item.text, purpose: item.purpose, code: item.code },
        scan.eol
      );
    },
    [scan, source, doc.items]
  );

  // ---- keyboard ----------------------------------------------------------------
  useEffect(function () {
    function onKey(e) {
      const inField = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement;
      if (e.key === "Escape") {
        setSelection(null);
        setMode("select");
      }
      if ((e.key === "Delete" || e.key === "Backspace") && selection && !inField) {
        e.preventDefault();
        if (selection.type === "edge") removeEdge(selection.index);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !inField) {
        e.preventDefault();
        undo();
      }
    }
    window.addEventListener("keydown", onKey);
    return function () { window.removeEventListener("keydown", onKey); };
  }, [selection, removeEdge, undo]);

  useEffect(
    function () {
      if (selection) setPanel("inspector");
    },
    [selection]
  );

  const selectedNode = selection && selection.type === "node" ? doc.items[selection.id] : null;
  const selectedStep =
    selection && selection.type === "step"
      ? teaching.steps.find(function (step) { return step.id === selection.id; }) || null
      : null;
  // Blocking = severity "error" (broken seed/edge/reference, quiz tag),
  // the same set CLI validate/merge refuse. Curriculum warnings pass.
  const blocking = blockingProblems(teaching).length;
  const latePayoffs = teaching.payoffs.filter(function (p) { return p.late || p.unresolved || p.moved; }).length;

  const selectWarningTarget = useCallback(
    function (id) {
      if (!id) return;
      if (docRef.current.items[id]) setSelection({ type: "node", id: id });
      else setSelection({ type: "step", id: id });
      setPanel("inspector");
    },
    []
  );

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden select-none">
      <header className="shrink-0 bg-cs-paper border-b border-cs-line px-4 py-2 flex flex-wrap items-center gap-2 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <img src={studioIcon} alt="" className="w-9 h-9 rounded-xl" />
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold leading-none tracking-tight">Concept Studio</h1>
            <p className="text-[11px] text-cs-muted mt-0.5 truncate max-w-[52vw]">
              {LESSONS.length} lessons · {flat.length} concepts · {teaching.steps.length} teaching steps · {status}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 ml-auto flex-wrap">
          <span className="hidden md:flex items-center gap-2.5 text-[11px] mr-1">
            <span className={(blocking ? "text-rose-700 font-medium" : "text-emerald-700") + " flex items-center gap-1"}>
              {blocking === 0 ? <Check size={12} /> : <X size={12} />}
              {blocking === 0 ? "no blocking errors" : blocking + " blocking error(s)"}
            </span>
            <span className="text-amber-700 flex items-center gap-1" title="Recorded forward references, recorded orphan names, late or unresolved mystery payoffs (curriculum warnings, not blocking)">
              <TriangleAlert size={12} /> {problems.forward.length} fwd · {problems.orphan.length} orphan · {latePayoffs} mystery
            </span>
          </span>
          <GateBadge gate={gate} />
          <ToolbarButton onClick={undo} disabled={!history.length} title="Ctrl+Z"><Undo2 size={13} /> Undo</ToolbarButton>
          <ToolbarButton onClick={applyColumnLayout} title="One lesson per column, order top to bottom"><Columns3 size={13} /> Columns</ToolbarButton>
          <ToolbarButton onClick={function () { setMode(mode === "connect" ? "select" : "connect"); }} active={mode === "connect"} title="Click a user, then its teacher">
            <ArrowLeftRight size={13} /> Connect{mode === "connect" ? <Check size={13} /> : ""}
          </ToolbarButton>
          <FileMenu
            onExport={exportMergeFile}
            onGraphBackup={function () { download("concept-graph-backup.json", JSON.stringify(doc.graph, null, 2)); }}
            onLoadBackup={loadGraphBackup}
          />
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <Outline
          lessons={LESSONS}
          order={doc.order}
          items={doc.items}
          verdictOf={verdictOf}
          selection={selection}
          steps={teaching.steps}
          warningsByNode={warningsByNode}
          payoffs={teaching.payoffs}
          onSelect={function (id) { setSelection({ type: "node", id: id }); }}
          onSelectStep={function (id) { setSelection({ type: "step", id: id }); }}
          onMove={moveConcept}
        />
        <main className="flex-1 relative min-w-0 min-h-[240px] lg:min-h-0">
          <Canvas
            nodes={nodes}
            blocks={blocks}
            edges={doc.graph.edges}
            selection={selection}
            mode={mode}
            onSelect={setSelection}
            onSelectLesson={function () {}}
            onNodeDrag={setPosition}
            onDropIntoLesson={moveConcept}
            onConnect={addEdge}
            onToggleCollapse={toggleLessonCollapse}
            onModeHandled={function () { setMode("select"); }}
          />
        </main>
        <aside className="w-full lg:w-[350px] shrink-0 bg-cs-paper border-t lg:border-t-0 lg:border-l border-cs-line flex flex-col min-h-0 flex-1 lg:flex-none">
          <div className="flex border-b border-cs-line shrink-0">
            <button
              className={"flex-1 py-2 text-xs font-semibold " + (panel === "inspector" ? "bg-cs-chip-strong text-cs-chip-strong-ink" : "text-cs-muted hover:bg-cs-chip-soft hover:text-cs-chip-muted")}
              onClick={function () { setPanel("inspector"); }}
            >
              Inspector
            </button>
            <button
              className={"flex-1 py-2 text-xs font-semibold " + (panel === "checks" ? "bg-cs-chip-strong text-cs-chip-strong-ink" : "text-cs-muted hover:bg-cs-chip-soft hover:text-cs-chip-muted")}
              onClick={function () { setPanel("checks"); }}
            >
              Discipline check
            </button>
          </div>
          <div className="cs-scroll flex-1 overflow-y-auto p-3">
            {panel === "inspector" ? (
              selectedNode ? (
                <Inspector
                  id={selection.id}
                  item={selectedNode}
                  verdict={verdictOf(selection.id)}
                  newNames={(doc.graph.nodes[selection.id] && doc.graph.nodes[selection.id].newNames) || []}
                  override={doc.graph.overrides[selection.id] || null}
                  nameSeeds={teaching.nameSeeds}
                  edges={doc.graph.edges}
                  nodes={nodes}
                  flat={flat}
                  preview={previewBlock(selection.id)}
                  canPreviewReal={Boolean(scan)}
                  onField={updateField}
                  onSnapshot={snapshot}
                  onNewNames={setNewNames}
                  onOverride={setOverride}
                  onSelect={setSelection}
                  onRemoveEdge={removeEdge}
                  onUpdateEdge={updateEdge}
                />
              ) : selectedStep ? (
                <StepInspector
                  step={selectedStep}
                  steps={teaching.steps}
                  warnings={warningsByNode[selectedStep.id] || []}
                  payoff={teaching.payoffs.find(function (p) { return p.lessonId === selectedStep.lessonId; })}
                  onSelectTarget={selectWarningTarget}
                />
              ) : (
                <EmptyInspector />
              )
            ) : (
              <ChecksPanel
                lessons={LESSONS}
                order={doc.order}
                verdictOf={verdictOf}
                teaching={teaching}
                gate={gate}
                onWarnClick={selectWarningTarget}
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function GateBadge(props) {
  const gate = props.gate;
  if (gate.state === "ok") {
    return (
      <span className="h-8 px-2.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center gap-1.5">
        <Check size={12} /> serializer gate
      </span>
    );
  }
  if (gate.state === "failed") {
    return (
      <span
        className="h-8 px-2.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1.5"
        title={gate.problems && gate.problems.map(function (p) { return p.reason; }).join("\n")}
      >
        <X size={12} /> serializer gate, merge blocked
      </span>
    );
  }
  if (gate.state === "off") {
    return (
      <span className="h-8 px-2.5 rounded-lg bg-cs-chip-soft text-cs-chip-muted border border-cs-chip-line text-xs font-semibold flex items-center">
        gate n/a (no source)
      </span>
    );
  }
  return (
    <span className="h-8 px-2.5 rounded-lg bg-cs-chip-soft text-cs-chip-faint border border-cs-chip-line text-xs font-semibold flex items-center">
      checking gate…
    </span>
  );
}

function ToolbarButton(props) {
  return (
    <button
      onClick={props.onClick}
      title={props.title}
      disabled={props.disabled}
      className={
        "h-8 px-3 rounded-lg text-xs font-semibold border transition inline-flex items-center justify-center gap-1.5 " +
        (props.primary
          ? "bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700"
          : props.active
            ? "bg-indigo-50 text-indigo-800 border-indigo-300"
            : "bg-cs-chip text-cs-chip-ink border-cs-chip-edge hover:bg-cs-chip-soft") +
        (props.disabled ? " opacity-40 cursor-default" : "")
      }
    >
      {props.children}
    </button>
  );
}

function FileMenu(props) {
  const [open, setOpen] = useState(false);
  const inputRef = useRef(null);

  useEffect(function () {
    if (!open) return undefined;
    function onKey(e) { if (e.key === "Escape") setOpen(false); }
    window.addEventListener("keydown", onKey);
    return function () { window.removeEventListener("keydown", onKey); };
  }, [open]);

  const itemClass = "w-full h-8 px-2.5 rounded-lg text-xs font-medium text-cs-chip-ink flex items-center gap-1.5 hover:bg-cs-chip-soft text-left";

  return (
    <div className="relative">
      <ToolbarButton onClick={function () { setOpen(!open); }} active={open} title="Export, backup, restore">
        <FileDown size={13} /> File <ChevronDown size={12} />
      </ToolbarButton>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={function () { setOpen(false); }} />
          <div className="absolute right-0 top-full mt-1 z-40 w-56 p-1.5 bg-cs-chip border border-cs-chip-line rounded-xl shadow flex flex-col gap-0.5">
            <button className={itemClass} title="Download the file for npm run studio:merge" onClick={function () { setOpen(false); props.onExport(); }}>
              <Download size={13} /> Export merge file
            </button>
            <button className={itemClass} title="Graph metadata backup" onClick={function () { setOpen(false); props.onGraphBackup(); }}>
              <Save size={13} /> Graph backup
            </button>
            <button className={itemClass} title="Restore a previously saved graph backup" onClick={function () { if (inputRef.current) inputRef.current.click(); }}>
              <FileUp size={13} /> Load backup
            </button>
          </div>
        </>
      )}
      {/* Lives outside the conditional so the native file picker survives the menu closing. */}
      <input
        ref={inputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={function (e) { if (e.target.files[0]) props.onLoadBackup(e.target.files[0]); e.target.value = ""; setOpen(false); }}
      />
    </div>
  );
}


function StepInspector(props) {
  const step = props.step;
  const typeMeta = STEP_TYPES[step.type];
  const conceptLabel = {};
  const conceptTitle = {};
  props.steps.forEach(function (s) {
    if (s.type === "concept") {
      conceptLabel[s.id] = "L" + s.lessonId + " C" + (s.conceptIndex + 1);
      conceptTitle[s.id] = s.title;
    }
  });
  const metaBits = [];
  if (step.type === "mystery" && props.payoff) {
    metaBits.push(
      props.payoff.unresolved
        ? "Payoff: unresolved"
        : props.payoff.broken
          ? "Payoff: resolver id matches no concept"
          : props.payoff.movedEarlier && !props.payoff.movedLater
            ? "Payoff: resolved before the mystery is posed (resolver in an earlier lesson)"
            : props.payoff.moved
              ? "Payoff: resolver moved out of the lesson"
          : "Payoff: Concept " + props.payoff.payoff + (props.payoff.late ? " (after Concept 3)" : "")
    );
  }
  if (step.type === "exercise") {
    metaBits.push("Task: " + (step.meta.hasTask ? "exerciseTask" : "falls back to exercise text"));
    metaBits.push("Constraints: " + step.meta.constraintCount + " · Done when: " + (step.meta.hasDoneWhen ? "yes" : "missing"));
    metaBits.push("Checker: " + (step.meta.hasChecker ? "yes" : "missing"));
    metaBits.push("Solutions: " + (step.meta.solutionTitles.join(", ") || "none"));
    metaBits.push("Starter: " + (step.meta.hasStarter ? "yes" : "missing"));
  }
  if (step.type === "rules") {
    metaBits.push("Checklist items: " + step.meta.checklistCount);
    metaBits.push("Real talk: " + (step.meta.hasRealTalk ? "yes" : "missing"));
  }
  if (step.type === "model") {
    metaBits.push("Recalls " + step.meta.conceptCount + " concepts in this lesson");
    metaBits.push("Prompt: " + (step.meta.notePrompt || "generic fallback"));
    metaBits.push("Key terms: " + ((step.meta.noteTerms || []).join(", ") || "none, falls back to concept headings"));
  }
  (step.meta.seeds || []).forEach(function (seed) {
    metaBits.push(
      "Seeds " + seed.name + " (" + (seed.seedKind === "named-only" ? "named only" : "seed meaning") + "): " +
        (seed.meaning || "no meaning recorded") + " Full teaching " + (conceptLabel[seed.fullTeaching] || seed.fullTeaching || "nowhere") + "."
    );
  });
  (step.meta.fullTeaching || []).forEach(function (seed) {
    metaBits.push("Full teaching of " + seed.name + ", seeded at " + (conceptLabel[seed.seededAt] || seed.seededAt || "nowhere") + ".");
  });
  if (step.meta.note) metaBits.push(step.meta.note);
  return (
    <div className="text-xs leading-relaxed">
      <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: typeMeta.color }}>
        Lesson {step.lessonId} · step {step.stepIndex + 1} · {typeMeta.label}
        {step.present ? "" : " · missing"}
      </p>
      <p className="font-semibold text-sm mt-1">{step.title}</p>
      {metaBits.length > 0 && (
        <ul className="mt-2 space-y-1 text-cs-muted">
          {metaBits.map(function (bit, i) {
            return <li key={i}>{bit}</li>;
          })}
        </ul>
      )}
      {step.refs.length > 0 && (
        <div className="mt-3">
          <p className="font-semibold text-[11px]">References</p>
          <ul className="mt-1 space-y-1">
            {step.refs.map(function (ref, i) {
              return (
                <li key={i}>
                  <button
                    className="text-left text-cs-muted hover:text-indigo-700"
                    disabled={!ref.to}
                    onClick={function () { props.onSelectTarget(ref.to); }}
                  >
                    <span className="font-mono text-[10px] text-cs-faint">{ref.kind}</span>{" "}
                    {ref.names && ref.names.length ? ref.names.join(", ") + " → " : ""}
                    {ref.to ? (conceptLabel[ref.to] || ref.to) + (conceptTitle[ref.to] ? ": " + conceptTitle[ref.to] : "") : "nowhere (orphan)"}
                    <span className="text-cs-faint"> ({ref.source})</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {props.warnings.length > 0 && (
        <div className="mt-3">
          <p className="font-semibold text-[11px] text-amber-700">Warnings</p>
          <ul className="mt-1 space-y-1 text-cs-muted">
            {props.warnings.map(function (w, i) {
              return <li key={i}>{w.reason}</li>;
            })}
          </ul>
        </div>
      )}
      <p className="mt-3 text-[10px] text-cs-faint">
        Teaching references are curated in concept-graph.json (teaching section). Concept order is edited
        here; the merge CLI remaps reference ids when concepts move.
      </p>
    </div>
  );
}

function EmptyInspector() {
  return (
    <div className="text-xs text-cs-muted leading-relaxed">
      <p className="font-semibold text-sm text-cs-ink mb-2">Nothing selected</p>
      <p className="mb-2">Click a concept card or an edge on the canvas, or any step in the teaching timeline.</p>
      <ul className="list-disc pl-4 space-y-1">
        <li>Drag a card's <b>+</b> handle onto its teacher to record a "uses" edge.</li>
        <li>Reorder concepts in the <b>timeline</b> (left): mystery payoff, exercise practise and forward refs update as you move them.</li>
        <li>Watch forward refs flip as you rearrange.</li>
        <li><b>Export merge file</b>, then run <code className="font-code">npm run studio:merge concept-studio-export.json</code>.</li>
      </ul>
    </div>
  );
}
