import { useState } from "react";
import { highlight } from "../lib/highlight.jsx";
import { useInlineRun } from "../lib/useInlineRun.js";
import Icon from "./Icon.jsx";
import Tooltip from "./Tooltip.jsx";

function legacyCopy(text) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "-1000px";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch (err) {
    ok = false;
  }
  document.body.removeChild(area);
  return ok;
}

const STATUS_TEXT = {
  running: "running…",
  timeout: "stopped after 2.2s",
  blocked: "blocked by course rules",
};

export default function CodeBlock({
  code,
  kindLabel,
  purpose,
  onPlayground,
  minimal = false,
  className = "",
  maxHeight,
  runnable = true,
}) {
  const [copied, setCopied] = useState(false);
  const output = useInlineRun(code);
  const hasOutput = output.lines.length > 0 || output.status === "running";

  function copy() {
    function done() {
      setCopied(true);
      window.setTimeout(function () {
        setCopied(false);
      }, 1200);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(done, function () {
        if (legacyCopy(code)) done();
      });
    } else if (legacyCopy(code)) {
      done();
    }
  }

  const action = (
    <div className="flex items-center gap-1">
      {runnable ? (
        <Tooltip label="Run this code here">
          <button type="button" onClick={output.run} className="btn h-7 px-2 gap-1">
            <Icon name="play" size={11} />
            <span className="hidden sm:inline">Run</span>
          </button>
        </Tooltip>
      ) : null}
      {runnable && onPlayground ? (
        <Tooltip label="Copy to playground">
          <button
            type="button"
            onClick={function () {
              onPlayground(code);
            }}
            className="btn h-7 w-7 p-0"
            aria-label="Copy to playground"
          >
            <Icon name="squareArrowOutUpRight" size={12} />
          </button>
        </Tooltip>
      ) : null}
      <Tooltip label="Copy code">
        <button
          type="button"
          onClick={copy}
          className="btn h-7 px-2 gap-1"
          aria-label={copied ? "Copied" : "Copy code"}
        >
          <Icon name={copied ? "check" : "copy"} size={12} />
          <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
        </button>
      </Tooltip>
    </div>
  );

  return (
    <div
      className={
        "relative overflow-hidden bg-card " +
        (minimal ? "" : "mt-3 ") +
        className
      }
    >
      {purpose ? (
        <p className="purpose-line mb-2">
          <strong>Look for:</strong> {purpose}
        </p>
      ) : null}
      {kindLabel ? (
        <div className="flex items-center justify-between gap-2 bg-card py-1.5">
          <span className="code-kind">{kindLabel}</span>
          {action}
        </div>
      ) : (
        <div className="absolute right-2 top-2 z-10 opacity-70 transition-opacity hover:opacity-100 focus-within:opacity-100">
          {action}
        </div>
      )}
      <pre
        className="code scrollbar-auto-hide overflow-x-auto py-2 pr-3 text-[12.5px] leading-[1.8] text-paper"
        style={maxHeight ? { maxHeight, overflowY: "auto" } : undefined}
      >
        <code className="mono">{highlight(code)}</code>
      </pre>
      {hasOutput ? (
        <div className="border-t border-line bg-ink">
          <div className="flex items-center justify-between gap-2 pt-1.5">
            <span className="mono text-[10px] uppercase tracking-[0.12em] text-muted">Output</span>
            <div className="flex items-center gap-2">
              <span className="mono text-[10px] text-muted">
                {output.status === "done" && output.duration !== null
                  ? "done · " + output.duration + "ms"
                  : STATUS_TEXT[output.status] || ""}
              </span>
              <button
                type="button"
                onClick={output.clear}
                className="mono text-[10px] uppercase tracking-wide text-muted transition-colors hover:text-paper"
              >
                Clear
              </button>
            </div>
          </div>
          <div className="max-h-[240px] space-y-0.5 scrollbar-auto-hide overflow-y-auto pb-2 pt-1">
            {output.lines.map(function (line, index) {
              const tone =
                line.kind === "error"
                  ? "text-danger"
                  : line.kind === "warn"
                    ? "text-paper/70"
                    : line.kind === "result"
                      ? "text-muted"
                      : "text-paper/85";
              return (
                <div
                  key={index}
                  className={"mono text-[11px] leading-[1.75] whitespace-pre-wrap break-words " + tone}
                >
                  {line.text}
                </div>
              );
            })}
            {output.status === "running" ? (
              <div className="mono text-[11px] leading-[1.75] text-muted">running…</div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
