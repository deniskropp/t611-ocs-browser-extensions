import { useMemo, useState } from "react";
import extensionCss from "../../../../extensions/chrome/src/content/styles.css?raw";
import { contrastTable } from "@/lib/ocs/contrast";
import { nestSections, parseOcsMessage } from "@/lib/ocs/parser";
import { MARKER } from "@/lib/ocs/canon";

function benchMessage(sections: number): string {
  const lines = ["bench"];
  for (let i = 0; i < sections; i++) lines.push(`${MARKER}data/item${i}:n${i}`, `body ${i}`);
  return lines.join("\n");
}

export function QaPanel({
  streamText,
  onReplayStream,
}: {
  streamText: string;
  onReplayStream: () => void;
}) {
  const rows = useMemo(() => contrastTable(), []);
  const [benchMs, setBenchMs] = useState<string>("not run");
  const [host, setHost] = useState<"dark" | "light">("dark");

  function runDomBench() {
    const stage = document.createElement("div");
    stage.setAttribute("aria-hidden", "true");
    stage.style.position = "fixed";
    stage.style.left = "-9999px";
    document.body.appendChild(stage);
    const roots: HTMLElement[] = [];
    for (let i = 0; i < 50; i++) {
      const root = document.createElement("div");
      root.textContent = benchMessage(20);
      stage.appendChild(root);
      roots.push(root);
    }
    const start = performance.now();
    for (const root of roots) {
      const parsed = parseOcsMessage(root.textContent);
      nestSections(parsed.sections);
    }
    const elapsed = performance.now() - start;
    stage.remove();
    setBenchMs(`${elapsed.toFixed(2)} ms · ${elapsed < 16 ? "under" : "over"} 16 ms`);
  }

  const sample = `${MARKER}cmd/exec:Aurora\nExtension stylesheet sample.`;

  return (
    <section className="mt-4 rounded-xl border border-border bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">QA harness</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="min-h-11 rounded-md border border-border px-3 text-xs" onClick={onReplayStream}>
            Replay stream
          </button>
          <button type="button" className="min-h-11 rounded-md border border-border px-3 text-xs" onClick={runDomBench}>
            Run D-17 bench
          </button>
        </div>
      </div>
      <p className="mb-3 font-mono text-xs text-muted">D-17 · {benchMs}</p>
      <p className="mb-3 font-mono text-xs text-muted">Stream preview · {streamText.split("\n").length} lines visible</p>

      <div className="mb-3 flex gap-2">
        <button type="button" aria-pressed={host === "dark"} className="min-h-11 rounded-md border border-border px-3 text-xs" onClick={() => setHost("dark")}>
          Dark host
        </button>
        <button type="button" aria-pressed={host === "light"} className="min-h-11 rounded-md border border-border px-3 text-xs" onClick={() => setHost("light")}>
          Light host
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left font-mono text-xs">
          <thead>
            <tr className="text-muted">
              <th className="py-1 pr-3">Token</th>
              <th className="py-1 pr-3">Host</th>
              <th className="py-1 pr-3">Background</th>
              <th className="py-1 pr-3">Ratio</th>
              <th className="py-1">AA</th>
            </tr>
          </thead>
          <tbody>
            {rows
              .filter((row) => row.host === host)
              .map((row) => (
                <tr key={`${row.token}-${row.background}`}>
                  <td className="py-1 pr-3">{row.token}</td>
                  <td className="py-1 pr-3">{row.host}</td>
                  <td className="py-1 pr-3">{row.background}</td>
                  <td className="py-1 pr-3">{row.ratio.toFixed(2)}</td>
                  <td className="py-1">{row.pass ? "pass" : "fail"}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <h3 className="mt-4 mb-2 text-sm font-semibold">Extension stylesheet</h3>
      <iframe
        title="Extension stylesheet sample"
        className="h-40 w-full rounded-md border border-border bg-bg"
        srcDoc={`<!doctype html><html data-ocs-theme="ocs" data-ocs-host="${host}"><head><style>${extensionCss}</style></head><body style="margin:12px;background:${host === "light" ? "#ffffff" : "#0e1116"};color:${host === "light" ? "#1f2328" : "#e6edf3"}"><span class="ocs-section-header ocs-type-cmd">${sample.split("\n")[0]}</span><div class="ocs-section-body">${sample.split("\n")[1]}</div></body></html>`}
      />
    </section>
  );
}
