import { useEffect, useMemo, useRef, useState } from "react";
import { lintSource, summarize } from "../lib/lint.js";
import {
  DEFAULT_PRESET,
  PREVIEW_HTML,
  PRESET_GROUPS,
  getPreset,
} from "../lib/presets.js";
import { runInIframe, runInWorker } from "../lib/sandbox.js";
import {
  buildExerciseCheckCode,
  getExerciseCheck,
  parseExerciseCheckResult,
} from "../lib/exerciseChecks.js";
import {
  clearStoredExerciseCheck,
  saveExerciseCheck,
  storedExerciseCheck,
} from "../lib/exerciseCheckStorage.js";
import { navigate } from "../lib/router.js";
import { applyEditorKey } from "../lib/editorIndent.js";
import Icon from "./Icon.jsx";
import Tooltip from "./Tooltip.jsx";
import { PageHeader, Pill } from "./PageHeader.jsx";
import PreviewPane from "./PreviewPane.jsx";

const CUSTOM = "custom";

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(function () {});
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.top = "-1000px";
  document.body.appendChild(area);
  area.select();
  try {
    document.execCommand("copy");
  } catch (err) {
    // ignore
  }
  document.body.removeChild(area);
}

export default function Playground({
  route = { query: {} },
  request,
  embedded = false,
  onPrimaryChange,
  initialCode,
  initialLabel,
  initialCheckLessonId,
  storageKey,
}) {
  const presetInitial = (route.query.preset && getPreset(route.query.preset)) || DEFAULT_PRESET;
  const savedCode = storageKey
    ? (() => {
        try {
          return window.localStorage.getItem(storageKey);
        } catch (err) {
          return null;
        }
      })()
    : null;
  const initial = embedded
    ? {
        id: CUSTOM,
        code: savedCode || initialCode || presetInitial.code,
        label: initialLabel || "Exercise",
        checkLessonId: initialCheckLessonId || null,
      }
    : presetInitial;
  const [presetId, setPresetId] = useState(initial.id);
  const [code, setCode] = useState(initial.code);
  const [label, setLabel] = useState(initial.label);
  // Reset target: the starter (embedded) or preset code, never the saved
  // draft restored above. The draft is what Reset replaces, with undo.
  const [base] = useState(
    embedded
      ? {
          code: initialCode || presetInitial.code,
          label: initialLabel || "Exercise",
          checkLessonId: initialCheckLessonId || null,
        }
      : { code: presetInitial.code, label: presetInitial.label, checkLessonId: presetInitial.checkLessonId || null }
  );
  const [undoCode, setUndoCode] = useState(null);
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState("console");
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState("idle");
  const [duration, setDuration] = useState(null);
  const [fallback, setFallback] = useState(false);
  const [previewRun, setPreviewRun] = useState(0);
  const [previewGeneration, setPreviewGeneration] = useState(0);
  const [checkLessonId, setCheckLessonId] = useState(initial.checkLessonId || null);
  const [initialCheck] = useState(function () {
    try {
      return storedExerciseCheck(window.localStorage, initial.checkLessonId, initial.code);
    } catch (err) {
      return null;
    }
  });
  const [checkResults, setCheckResults] = useState(initialCheck ? initialCheck.results : null);
  const [checkError, setCheckError] = useState(initialCheck ? initialCheck.error : null);

  const editorRef = useRef(null);
  const gutterRef = useRef(null);
  const logHostRef = useRef(null);
  const hiddenHostRef = useRef(null);
  const runnerRef = useRef(null);
  const startedRef = useRef(0);
  const lastRequestRef = useRef(0);
  const checkingRef = useRef(false);
  const checkingCodeRef = useRef(null);
  const checkingLessonRef = useRef(null);
  // Generation token for the in-flight run or answer check. Every edit,
  // request replacement, preset/reset/mode change and new run bumps it,
  // so a stale completion (queued worker message, preview event, the
  // done a cancel emits) can never overwrite current state.
  const generationRef = useRef(0);
  const resetRef = useRef(null);
  const undoRef = useRef(null);
  const runRef = useRef(null);

  const violations = useMemo(function () {
    return lintSource(code);
  }, [code]);
  const summary = summarize(violations);
  const errorViolations = violations.filter(function (v) { return v.severity === "error"; });
  const noteViolations = violations.filter(function (v) { return v.severity === "note"; });
  const canRun = errorViolations.length === 0;
  const lineCount = code.split("\n").length;
  const preset = getPreset(presetId);
  const note = preset ? preset.note : label;
  const exerciseCheck = getExerciseCheck(checkLessonId);
  const checkPassed =
    checkResults !== null &&
    checkResults.length > 0 &&
    checkResults.every(function (result) { return result.pass; });

  // Exactly one accent primary while the code can run: Check answer in
  // an embedded exercise, Run everywhere else. Blocked code has none.
  // Report it so the lesson bottom Next demotes only while it exists.
  useEffect(
    function () {
      if (!onPrimaryChange) return undefined;
      onPrimaryChange(canRun);
      return function () {
        onPrimaryChange(false);
      };
    },
    [canRun, onPrimaryChange]
  );

  useEffect(
    function () {
      if (!storageKey) return;
      try {
        window.localStorage.setItem(storageKey, code);
      } catch (err) {}
    },
    [code, storageKey]
  );

  useEffect(
    function () {
      if (!request || !request.at || request.at === lastRequestRef.current) return;
      lastRequestRef.current = request.at;
      // Replacing the code invalidates any in-flight run or check and
      // clears the preview, which was showing the previous code.
      invalidateRun();
      setPreviewRun(0);
      setPresetId(CUSTOM);
      setCode(request.code);
      setLabel(request.label || "Custom code");
      setCheckLessonId(request.checkLessonId || null);
      setUndoCode(null);
      clearCheckState(request.checkLessonId || null);
      checkingRef.current = false;
      setLogs([]);
      setStatus("idle");
      setDuration(null);
      setFallback(false);
    },
    [request]
  );

  useEffect(
    function () {
      const id = route.query.preset;
      if (!id || id === CUSTOM || id === presetId) return;
      if (!getPreset(id)) return;
      choosePreset(id);
    },
    // Only react to the URL. Depending on presetId here makes the effect fire
    // with a stale route right after choosePreset updates the state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [route.query.preset]
  );

  useEffect(
    function () {
      return function () {
        generationRef.current += 1;
        checkingRef.current = false;
        const runner = runnerRef.current;
        runnerRef.current = null;
        if (runner) {
          if (runner.cancel) runner.cancel();
          if (runner.destroy) runner.destroy();
        }
      };
    },
    []
  );

  useEffect(
    function () {
      if (logHostRef.current) {
        logHostRef.current.scrollTop = logHostRef.current.scrollHeight;
      }
    },
    [logs]
  );

  function clearCheckState(lessonId) {
    setCheckResults(null);
    setCheckError(null);
    try {
      clearStoredExerciseCheck(window.localStorage, lessonId || checkLessonId);
    } catch (err) {}
  }

  // Every editor edit goes through here so a stale check result can
  // never survive a code change, whichever key produced the edit. An
  // in-flight run or answer check is stopped and invalidated too: its
  // completion describes code that no longer exists.
  function changeCode(next) {
    invalidateRun();
    if (status === "running") {
      setStatus("idle");
      setDuration(null);
      setLogs([]);
      setFallback(false);
      if (mode === "preview") setPreviewRun(0);
    }
    setCode(next);
    clearCheckState();
    setUndoCode(null);
  }

  function handleEvent(generation, event) {
    if (generation !== generationRef.current) return;
    if (event.type === "log") {
      setLogs(function (prev) {
        return prev.concat([{ kind: "log", text: event.payload }]);
      });
    } else if (event.type === "warn") {
      setLogs(function (prev) {
        return prev.concat([{ kind: "warn", text: event.payload }]);
      });
    } else if (event.type === "error") {
      if (checkingRef.current) {
        setCheckError(event.payload);
        try {
          saveExerciseCheck(
            window.localStorage,
            checkingLessonRef.current,
            checkingCodeRef.current,
            null,
            event.payload
          );
        } catch (err) {}
      }
      setLogs(function (prev) {
        const next = prev.concat([{ kind: "error", text: event.payload }]);
        if (
          event.payload.indexOf("document is not defined") !== -1 ||
          event.payload.indexOf("window is not defined") !== -1
        ) {
          return next.concat([
            {
              kind: "hint",
              text: "Console mode has no DOM. Switch to Preview to run document or window code.",
            },
          ]);
        }
        return next;
      });
    } else if (event.type === "result") {
      const parsedCheck = checkingRef.current
        ? parseExerciseCheckResult(event.payload)
        : null;
      if (parsedCheck) {
        setCheckResults(parsedCheck);
        setCheckError(null);
        try {
          saveExerciseCheck(
            window.localStorage,
            checkingLessonRef.current,
            checkingCodeRef.current,
            parsedCheck,
            null
          );
        } catch (err) {}
        return;
      }
      setLogs(function (prev) {
        return prev.concat([{ kind: "result", text: "=> " + event.payload }]);
      });
    } else if (event.type === "done") {
      if (checkingRef.current && event.timedOut) {
        setCheckError("The answer check timed out.");
        try {
          saveExerciseCheck(
            window.localStorage,
            checkingLessonRef.current,
            checkingCodeRef.current,
            null,
            "The answer check timed out."
          );
        } catch (err) {}
      }
      checkingRef.current = false;
      setStatus(event.timedOut ? "timeout" : "done");
      setFallback(!!event.fallback && mode !== "preview");
      setDuration(Date.now() - startedRef.current);
      const runner = runnerRef.current;
      runnerRef.current = null;
      if (event.fallback && runner && runner.destroy) {
        runner.destroy();
      }
    }
  }

  // Stop the current runner and invalidate its generation first, so
  // the done event a worker cancel emits synchronously, and any
  // already-queued message, are ignored as stale.
  function invalidateRun() {
    generationRef.current += 1;
    checkingRef.current = false;
    const runner = runnerRef.current;
    runnerRef.current = null;
    if (!runner) return;
    if (runner.cancel) runner.cancel();
    if (runner.destroy) runner.destroy();
  }

  function run(checkAnswer) {
    if (status === "running") {
      invalidateRun();
      if (mode === "preview") setPreviewRun(0);
      setStatus("idle");
      return;
    }

    if (!canRun) {
      setLogs(function (prev) {
        return prev.concat([
          {
            kind: "error",
            text:
              "Blocked by Tier 2 sugar: fix the errors above before running. Use function, not arrow; var, not let/const; for(;;), not for...of.",
          },
        ]);
      });
      return;
    }

    invalidateRun();
    const generation = generationRef.current + 1;
    generationRef.current = generation;
    setLogs([]);
    setDuration(null);
    setFallback(false);
    setStatus("running");
    startedRef.current = Date.now();
    checkingRef.current = !!checkAnswer && !!exerciseCheck;
    checkingCodeRef.current = checkingRef.current ? code : null;
    checkingLessonRef.current = checkingRef.current ? checkLessonId : null;
    if (checkingRef.current) {
      setMode("console");
      setCheckResults(null);
      setCheckError(null);
    }

    if (mode === "preview" && !checkingRef.current) {
      setPreviewGeneration(generation);
      setPreviewRun(function (value) {
        return value + 1;
      });
      return;
    }

    const codeToRun = checkingRef.current
      ? buildExerciseCheckCode(code, checkLessonId)
      : code;
    const onEvent = function (event) {
      handleEvent(generation, event);
    };
    const options = { code: codeToRun, timeout: 2200, onEvent };
    try {
      runnerRef.current = runInWorker(options);
    } catch (err) {
      setFallback(true);
      runnerRef.current = runInIframe({
        code: codeToRun,
        html: PREVIEW_HTML,
        container: hiddenHostRef.current,
        onEvent,
      });
    }
  }

  function choosePreset(id) {
    if (id === CUSTOM) {
      setPresetId(CUSTOM);
      return;
    }
    const next = getPreset(id);
    if (!next) return;
    invalidateRun();
    setPresetId(id);
    setLabel(next.label);
    changeCode(next.code);
    setCheckLessonId(next.checkLessonId || null);
    clearCheckState(next.checkLessonId || null);
    setLogs([]);
    setStatus("idle");
    setDuration(null);
    setFallback(false);
    setPreviewRun(0);
    navigate("/playground?preset=" + id);
  }

  function resetPreset() {
    const target = embedded ? base : preset || DEFAULT_PRESET;
    if (code === target.code) return;
    invalidateRun();
    setUndoCode(code);
    setCode(target.code);
    setLabel(target.label);
    setCheckLessonId(target.checkLessonId || null);
    clearCheckState(target.checkLessonId || null);
    setLogs([]);
    setStatus("idle");
    setDuration(null);
    setFallback(false);
    setPreviewRun(0);
    // Reset disables itself once the starter is back; move focus to
    // the Undo reset button that appears in its place.
    window.requestAnimationFrame(function () {
      if (undoRef.current) undoRef.current.focus();
    });
  }

  function undoReset() {
    if (undoCode === null) return;
    invalidateRun();
    setCode(undoCode);
    setUndoCode(null);
    clearCheckState();
    setStatus("idle");
    setLogs([]);
    setPreviewRun(0);
    // Undo unmounts itself; focus returns to Reset, now re-enabled.
    window.requestAnimationFrame(function () {
      if (resetRef.current) resetRef.current.focus();
    });
  }

  function jump(violation) {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const start = violation.index;
    const end = start + Math.max(1, String(violation.found).length);
    editor.setSelectionRange(start, end);
    const lineHeight = 21;
    editor.scrollTop = Math.max(0, (violation.line - 1) * lineHeight - 40);
    if (gutterRef.current) gutterRef.current.scrollTop = editor.scrollTop;
  }

  function onKeyDown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      run();
      return;
    }
    applyEditorKey(event, code, changeCode);
  }

  const statusLabel =
    status === "idle"
      ? "ready"
      : status === "running"
        ? "running"
        : status === "timeout"
          ? "timeout"
          : duration === null
            ? "done"
            : duration + " ms";

  const statusTone =
    status === "timeout" ? "danger" : status === "running" ? "accent" : status === "done" ? "good" : "muted";

  return (
    <div className={embedded ? "embedded-playground mt-4" : ""}>
      {embedded ? null : (
      <PageHeader
        eyebrow="Section 05: Playground"
        title="Run real code"
        subtitle="A worker-isolated console, a rule checker that points at the exact token, and a visible preview for DOM code. Nothing is bundled and nothing is transpiled."
        aside={
          <div className="flex flex-wrap gap-2">
            <div className="flex overflow-hidden rounded-lg border border-line">
              <button
                type="button"
                onClick={function () {
                  invalidateRun();
                  setPreviewRun(0);
                  if (status === "running") setLogs([]);
                  setMode("console");
                  setStatus("idle");
                }}
                aria-pressed={mode === "console"}
                className={
                  "mono px-3 py-2 text-[10px] uppercase tracking-wide " +
                  (mode === "console"
                    ? "bg-line font-bold text-paper"
                    : "bg-card2 text-muted hover:text-paper")
                }
              >
                Console
              </button>
              <button
                type="button"
                onClick={function () {
                  invalidateRun();
                  setPreviewRun(0);
                  if (status === "running") setLogs([]);
                  setMode("preview");
                  setStatus("idle");
                }}
                aria-pressed={mode === "preview"}
                className={
                  "mono px-3 py-2 text-[10px] uppercase tracking-wide " +
                  (mode === "preview"
                    ? "bg-line font-bold text-paper"
                    : "bg-card2 text-muted hover:text-paper")
                }
              >
                Preview
              </button>
            </div>
          </div>
        }
      />
      )}

      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        {embedded ? (
          <div className="min-w-0 flex-1" aria-hidden="true" />
        ) : (
          <>
        <label className="sr-only" htmlFor="preset-select">
          Preset
        </label>
        <select
          id="preset-select"
          value={presetId}
          onChange={function (event) {
            choosePreset(event.target.value);
          }}
          className="mono h-10 min-w-0 flex-1 rounded-lg border border-line bg-card px-3 text-[11px] text-paper focus:border-accent/50 focus:outline-none"
        >
          {presetId === CUSTOM ? <option value={CUSTOM}>Custom, {label}</option> : null}
          {PRESET_GROUPS.map(function (group) {
            return (
              <optgroup key={group.id} label={group.label}>
                {group.presets.map(function (item) {
                  return (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  );
                })}
              </optgroup>
            );
          })}
        </select>
          </>
        )}
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <Tooltip label={embedded ? "Reset to the starter code" : "Reset to the preset code"}>
            <button
              ref={resetRef}
              type="button"
              onClick={resetPreset}
              disabled={code === (embedded ? base : preset || DEFAULT_PRESET).code}
              className="mono flex h-10 items-center gap-1.5 px-2 text-[11px] uppercase tracking-wide text-muted transition-colors hover:text-paper disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Icon name="reset" size={13} />
              Reset
            </button>
          </Tooltip>
          {undoCode !== null ? (
            <button
              ref={undoRef}
              type="button"
              onClick={undoReset}
              className="mono flex h-10 items-center gap-1.5 px-2 text-[11px] uppercase tracking-wide text-paper underline decoration-line underline-offset-4 transition-colors hover:text-accent"
            >
              Undo reset
            </button>
          ) : null}
          <button
            type="button"
            onClick={function () {
              copyText(code);
              setCopied(true);
              window.setTimeout(function () { setCopied(false); }, 1200);
            }}
            aria-label={copied ? "Copied" : "Copy code"}
            className="mono flex h-10 items-center gap-1.5 px-2 text-[11px] uppercase tracking-wide text-muted transition-colors hover:text-paper"
          >
            <Icon name={copied ? "check" : "copy"} size={13} />
            {copied ? "Copied" : "Copy"}
          </button>
          <button ref={runRef} type="button" onClick={function () { run(false); }} className={"btn " + (canRun && !(embedded && exerciseCheck) ? "btn-accent" : "") + " h-10 px-4" + (!canRun ? " opacity-50" : "")} aria-label={status === "running" ? "Stop code" : "Run code"} disabled={!canRun}>
            <Icon name={status === "running" ? "close" : "play"} size={13} />
            {status === "running" ? "Stop" : canRun ? "Run" : "Blocked, fix errors"}
          </button>
        </div>
      </div>

      <p className="mono mb-3 text-[11px] leading-[1.5] text-muted">
        {embedded ? null : <>{note} </>}
        <span className="text-muted/70">
          Ctrl/Cmd+Enter to run · Enter keeps indentation · Tab indents · Esc leaves the editor
        </span>
      </p>

      <div className={"grid gap-5 " + (embedded ? "grid-cols-1" : "lg:grid-cols-2")}>
        <div className="min-w-0">
          <div className="overflow-hidden rounded-card border border-line bg-card">
            <div className="flex h-11 items-center justify-between border-b border-line bg-card2 px-4">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-good" />
                <span className="mono text-[11px] font-semibold uppercase tracking-[0.14em]">Editor</span>
              </div>
              <span className="mono text-[10px] text-muted">
                {lineCount} lines · {code.length} chars
              </span>
            </div>

            <div className={"flex " + (embedded ? "editor-surface h-[300px] sm:h-[340px]" : "h-[320px] lg:h-[440px]")}>
              <div
                ref={gutterRef}
                aria-hidden="true"
                className={"mono h-full w-10 shrink-0 overflow-hidden border-r border-line/60 bg-card2/60 px-2 py-3 text-right text-[11px] leading-[24px] text-muted/40 " + (embedded ? "hidden" : "")}
              >
                {Array.from({ length: lineCount }, function (_, index) {
                  return <div key={index}>{index + 1}</div>;
                })}
              </div>
              <textarea
                ref={editorRef}
                value={code}
                onChange={function (event) {
                  changeCode(event.target.value);
                }}
                onKeyDown={onKeyDown}
                onScroll={function (event) {
                  if (gutterRef.current) gutterRef.current.scrollTop = event.target.scrollTop;
                }}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                wrap={embedded ? "soft" : "off"}
                aria-label="Code editor"
                className={
                  "mono code-editor scrollbar-auto-hide h-full min-w-0 flex-1 resize-none p-3 text-[12.5px] leading-[24px] text-paper focus:outline-none " +
                  (embedded ? "bg-transparent" : "bg-ink")
                }
              />
            </div>

            <div className="flex items-center justify-between border-t border-line bg-card px-4 py-2">
              <span className="mono text-[10px] text-muted">var / function / prototype / for(;;)</span>
              <span className="mono text-[10px] text-muted">
                {summary.errors === 0 && summary.notes === 0 && summary.advice === 0
                  ? "clean"
                  : summary.errors + " errors · " + summary.notes + " notes · " + summary.advice + " advice"}
              </span>
            </div>
          </div>

          <div className={embedded ? "feedback-region mt-5" : "mt-3"}>
          <div className="overflow-hidden rounded-card border border-line bg-card">
            <div className="flex h-10 items-center justify-between border-b border-line bg-card2 px-4">
              <span className="mono text-[10px] uppercase tracking-[0.14em] text-muted">Rule check</span>
              <div className="flex items-center gap-2">
                {summary.errors === 0 && summary.notes === 0 ? (
                  <Pill tone="good">no errors</Pill>
                ) : (
                  <>
                    {summary.errors > 0 ? <Pill tone="danger">{summary.errors} errors</Pill> : null}
                    {summary.notes > 0 ? <Pill>{summary.notes} notes</Pill> : null}
                  </>
                )}
                {summary.advice > 0 ? <Pill>{summary.advice} advice</Pill> : null}
              </div>
            </div>

            {violations.length === 0 ? (
              <div className="flex items-start gap-2 p-4">
                <Icon name="check" size={13} className="mt-0.5 shrink-0 text-good" />
                <p className="mono text-[11px] leading-[1.6] text-muted">
                  No forbidden syntax found. This is the form the engine runs.
                </p>
              </div>
            ) : (
              <div className="max-h-[220px] scrollbar-auto-hide overflow-y-auto">
                {violations.slice(0, 40).map(function (violation, index) {
                  const isNote = violation.severity === "note";
                  return (
                    <button
                      key={violation.index + ":" + violation.ruleId + ":" + index}
                      type="button"
                      onClick={function () {
                        jump(violation);
                      }}
                      className="flex w-full items-start gap-3 border-b border-line/50 px-4 py-2 text-left transition-colors last:border-b-0 hover:bg-card2/60"
                    >
                      <span className="mono w-12 shrink-0 pt-0.5 text-[10px] text-muted">
                        {violation.line}:{violation.col}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-baseline gap-2">
                          <span
                            className={
                              "mono text-[11px] " +
                              (isNote || violation.severity === "advice" ? "text-paper/85" : "text-danger")
                            }
                          >
                            {violation.label}
                          </span>
                          {isNote ? (
                            <span className="mono text-[10px] text-muted/60">tier 1 · note</span>
                          ) : null}
                          <span className="mono truncate text-[10px] text-muted">{violation.found}</span>
                        </span>
                        <span className="mono mt-1 block text-[10px] leading-[1.5] text-muted">
                          write: {violation.real}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {violations.length > 40 ? (
              <div className="mono border-t border-line px-4 py-2 text-[10px] text-muted">
                Showing the first 40 of {violations.length} findings.
              </div>
            ) : null}
          </div>

          </div>
        </div>

        <div className="min-w-0">
          {mode === "console" ? (
            <div className="overflow-hidden rounded-card border border-line bg-card">
              <div className="flex h-11 items-center justify-between border-b border-line bg-card2 px-4">
                <div className="flex items-center gap-2">
                  <span
                    className={
                      "h-2 w-2 rounded-full " +
                      (status === "timeout"
                        ? "bg-danger"
                        : status === "running"
                          ? "bg-accent"
                          : "bg-good")
                    }
                  />
                  <span className="mono text-[11px] font-semibold uppercase tracking-[0.14em]">
                    Console
                  </span>
                  <Pill tone={statusTone}>{statusLabel}</Pill>
                </div>
                <button
                  type="button"
                  onClick={function () {
                    setLogs([]);
                    setStatus("idle");
                    setDuration(null);
                  }}
                  className="mono text-[10px] uppercase tracking-wide text-muted transition-colors hover:text-paper"
                >
                  Clear
                </button>
              </div>

              <div
                ref={logHostRef}
                className={"scrollbar-auto-hide overflow-y-auto p-4 " + (embedded ? "h-[200px] lg:h-[240px]" : "h-[320px] lg:h-[440px]")}
                aria-live="polite"
              >
                {logs.length === 0 ? (
                  <p className="mono text-[12px] leading-[1.7] text-muted/60">
                    Run the code to see console output. The return value is shown with a =&gt; prefix.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {logs.map(function (log, index) {
                      let tone = "text-paper";
                      if (log.kind === "error") tone = "text-danger";
                      else if (log.kind === "warn") tone = "text-paper/75";
                      else if (log.kind === "result") tone = "text-sky";
                      else if (log.kind === "hint") tone = "text-muted";
                      return (
                        <div key={index} className="mono flex gap-2 text-[12px] leading-[1.7]">
                          <span className="w-5 shrink-0 select-none text-right text-muted/40">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className={"min-w-0 whitespace-pre-wrap break-words " + tone}>
                            {log.text}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {status === "timeout" ? (
                  <div className="mono mt-3 rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[11px] leading-[1.5] text-danger">
                    Stopped after 2.2s. A synchronous loop cannot be interrupted politely, so the
                    worker was terminated.
                  </div>
                ) : null}
                {fallback ? (
                  <div className="mono mt-3 rounded-md border border-accent/30 bg-accent/10 px-3 py-2 text-[11px] leading-[1.5] text-accent">
                    Workers are unavailable here, so the code ran in an iframe without the hard
                    timeout.
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-card px-4 py-2">
                <span className="mono text-[10px] text-muted">
                  {logs.length} line{logs.length === 1 ? "" : "s"} · worker · no DOM · no storage · no network
                </span>
          {exerciseCheck ? (
              <button
              type="button"
              onClick={function () {
                run(true);
                // Check answer disables itself while running, which
                // would drop focus on the body. Move it to Stop without
                // scrolling: Stop lives in the editor toolbar, far from
                // the Console footer where Check answer now sits.
                window.requestAnimationFrame(function () {
                  if (runRef.current) runRef.current.focus({ preventScroll: true });
                });
              }}
              className={
                "btn h-10 px-4" +
                (embedded && canRun ? " btn-accent" : "") +
                (!canRun ? " opacity-50" : "")
              }
              aria-label="Check exercise answer"
              disabled={!canRun || status === "running"}
            >
              <Icon name="check" size={13} />
              Check answer
              </button>
          ) : null}
              </div>
          {exerciseCheck ? (
            <div className="border-t border-line">
              <div className="flex h-10 items-center justify-between border-b border-line bg-card2 px-4">
                <span className="mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  Answer check · Lesson {checkLessonId}
                </span>
                {checkResults ? (
                  <Pill tone={checkPassed ? "good" : "danger"}>
                    {checkPassed
                      ? "passed"
                      : checkResults.filter(function (result) { return result.pass; }).length +
                        " / " +
                        checkResults.length +
                        " passed"}
                  </Pill>
                ) : checkError ? (
                  <Pill tone="danger">failed to run</Pill>
                ) : (
                  <Pill>not checked</Pill>
                )}
              </div>
              {checkResults ? (
                <div>
                  {checkResults.map(function (result, index) {
                    return (
                      <div
                        key={result.name + ":" + index}
                        className="flex items-start gap-3 border-b border-line/50 px-4 py-2 last:border-b-0"
                      >
                        <Icon
                          name={result.pass ? "check" : "close"}
                          size={13}
                          className={
                            "mt-0.5 shrink-0 " + (result.pass ? "text-good" : "text-danger")
                          }
                        />
                        <div className="min-w-0">
                          <div className="mono text-[11px] leading-[1.5] text-paper">
                            {result.name}
                          </div>
                          {result.detail ? (
                            <div className="mono mt-0.5 text-[10px] leading-[1.5] text-muted">
                              {result.detail}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="mono p-4 text-[11px] leading-[1.6] text-muted">
                  {checkError
                    ? checkError
                    : "Press Check answer to run hidden tests against your exercise code."}
                </p>
              )}
            </div>
          ) : null}
            </div>
          ) : (
            <div className="overflow-hidden rounded-card border border-line bg-card">
              <div className="flex h-11 items-center justify-between border-b border-line bg-card2 px-4">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-good" />
                  <span className="mono text-[11px] font-semibold uppercase tracking-[0.14em]">
                    Preview
                  </span>
                  <Pill tone={statusTone}>{statusLabel}</Pill>
                </div>
                <button type="button" onClick={function () { run(false); }} className="btn h-7 px-3" aria-label="Run preview">
                  <Icon name="play" size={11} />
                  Run
                </button>
              </div>
              <div className="p-3">
                <PreviewPane
                  code={code}
                  html={PREVIEW_HTML}
                  runSignal={previewRun}
                  onEvent={function (event) {
                    handleEvent(previewGeneration, event);
                  }}
                  height={360}
                  placeholder="Press Run to execute the code in a visible sandboxed frame."
                />
              </div>
              <div className="border-t border-line px-4 py-2">
                <p className="mono text-[10px] leading-[1.5] text-muted">
                  Preview has a real DOM. A synchronous infinite loop cannot be interrupted here; use
                  Console mode when you need the hard timeout.
                </p>
              </div>
              {logs.length > 0 ? (
                <div className="max-h-[100px] scrollbar-auto-hide overflow-y-auto border-t border-line bg-card2/50 px-4 py-2">
                  {logs.slice(-4).map(function (log, index) {
                    return (
                      <div
                        key={index}
                        className={
                          "mono truncate text-[10.5px] leading-[1.6] " +
                          (log.kind === "error" ? "text-danger" : "text-muted")
                        }
                      >
                        {log.text}
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          )}

        </div>
      </div>

      <div ref={hiddenHostRef} className="hidden" aria-hidden="true" />
    </div>
  );
}
