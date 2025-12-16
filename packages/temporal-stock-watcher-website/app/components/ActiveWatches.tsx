import { useState, useEffect } from "react";
import { toast } from "sonner";
import { WatchCard } from "./WatchCard";
import { WatchDetail } from "./WatchDetail";
import { getStopLossTooltip, getTrailingStopTooltip } from "../utils/tooltips";
import React from "react";

export function ActiveWatches() {
  const [status, setStatus] = useState("Running");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [watches, setWatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const eventSource = new EventSource(`/api/stream?status=${status}`);

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setWatches(data);
        setLoading(false);
      } catch (e) {
        console.error("SSE Parse Error", e);
      }
    };

    eventSource.onerror = (err) => {
      console.error("SSE Connection Error", err);
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [status]);

  const handleStop = async (workflowId: string) => {
    if (!window.confirm("Are you sure you want to stop this watch?")) return;
    try {
      await fetch(`/api/watch/${workflowId}`, { method: "DELETE" });
      // Updates come via SSE
    } catch (e) {
      console.error(e);
      toast.error("Failed to stop watch");
    }
  };

  return (
    <section className="glass-card border border-zinc-800 rounded-2xl p-8 mb-8 shadow-[0_8px_32px_rgba(0,0,0,0.2)] transition-all duration-200 hover:border-white/10 hover:shadow-[0_12px_40px_rgba(0,0,0,0.3)]">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-zinc-100 flex items-center gap-3 accent-bar">
          Active Watches
        </h2>
        <div className="flex gap-4 items-center">
          <select
            value={status}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
              setStatus(e.target.value)
            }
            className="w-auto px-2 py-2 bg-black/20 border border-zinc-800 rounded-lg text-zinc-100 text-sm transition-all focus:outline-none focus:border-blue-500 focus:shadow-[0_0_0_2px_rgba(59,130,246,0.2)] focus:bg-black/40"
          >
            <option value="Running">Running</option>
            <option value="Completed">Completed</option>
            <option value="All">All</option>
          </select>
          <div className="flex gap-2 p-1">
            <button
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-all ${
                viewMode === "list"
                  ? "bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none shadow-[0_4px_12px_rgba(37,99,235,0.3)]"
                  : "border-zinc-800 bg-black/20 text-zinc-100 hover:bg-white/5"
              }`}
              onClick={() => setViewMode("list")}
            >
              List
            </button>
            <button
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-all ${
                viewMode === "grid"
                  ? "bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none shadow-[0_4px_12px_rgba(37,99,235,0.3)]"
                  : "border-zinc-800 bg-black/20 text-zinc-100 hover:bg-white/5"
              }`}
              onClick={() => setViewMode("grid")}
            >
              Grid
            </button>
          </div>
        </div>
      </div>

      {loading && watches.length === 0 ? (
        <div className="text-center p-8">
          <span className="spinning inline-block text-2xl">↻</span>
          <p className="text-zinc-400">Connecting to live stream...</p>
        </div>
      ) : watches.length === 0 ? (
        <p className="text-zinc-400 text-center">
          No watches found with status "{status}".
        </p>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
          {watches.map((wf) => (
            <WatchCard key={wf.workflowId} workflowId={wf.workflowId} />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-zinc-800">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="p-4 text-left text-sm bg-black/20 text-zinc-400 font-medium uppercase text-xs tracking-wider border-b border-zinc-800">
                  Workflow ID
                </th>
                <th className="p-4 text-left text-sm bg-black/20 text-zinc-400 font-medium uppercase text-xs tracking-wider border-b border-zinc-800">
                  Status
                </th>
                <th className="p-4 text-left text-sm bg-black/20 text-zinc-400 font-medium uppercase text-xs tracking-wider border-b border-zinc-800">
                  Target Price
                </th>
                <th className="p-4 text-left text-sm bg-black/20 text-zinc-400 font-medium uppercase text-xs tracking-wider border-b border-zinc-800">
                  Market Status
                </th>
                <th className="p-4 text-left text-sm bg-black/20 text-zinc-400 font-medium uppercase text-xs tracking-wider border-b border-zinc-800">
                  Conditions
                </th>
                <th className="p-4 text-left text-sm bg-black/20 text-zinc-400 font-medium uppercase text-xs tracking-wider border-b border-zinc-800">
                  Current Price
                </th>
                <th className="p-4 text-left text-sm bg-black/20 text-zinc-400 font-medium uppercase text-xs tracking-wider border-b border-zinc-800">
                  Start Time
                </th>
                <th className="p-4 text-left text-sm bg-black/20 text-zinc-400 font-medium uppercase text-xs tracking-wider border-b border-zinc-800">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {watches.map((wf) => (
                <React.Fragment key={wf.workflowId}>
                  <tr
                    onClick={() =>
                      setExpandedRow(
                        expandedRow === wf.workflowId ? null : wf.workflowId,
                      )
                    }
                    className={`cursor-pointer transition-colors hover:bg-blue-500/5 ${expandedRow === wf.workflowId ? "bg-white/5" : ""}`}
                  >
                    <td className="p-4 text-sm border-b border-zinc-800 last:border-b-0">
                      <code className="font-mono bg-black/30 px-2 py-1 rounded text-[0.85em] text-indigo-300">
                        <a
                          href={`http://localhost:8080/namespaces/default/workflows/${encodeURIComponent(
                            wf.workflowId,
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-300 hover:underline"
                        >
                          {wf.workflowId}
                        </a>
                      </code>
                    </td>
                    <td className="p-4 text-sm border-b border-zinc-800 last:border-b-0">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold tracking-wide ${
                          wf.status.toLowerCase() === "running"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : wf.status.toLowerCase() === "completed"
                              ? "bg-zinc-500/10 text-zinc-400 border border-zinc-500/20"
                              : "bg-red-500/10 text-red-400 border border-red-500/20"
                        }`}
                      >
                        {wf.status}
                      </span>
                    </td>
                    <td className="p-4 text-sm border-b border-zinc-800 last:border-b-0">
                      {wf.targetPrice ? `$${wf.targetPrice.toFixed(2)}` : "-"}
                    </td>
                    <td className="p-4 text-sm border-b border-zinc-800 last:border-b-0">
                      {wf.marketState ? (
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold tracking-wide ${
                            wf.marketState === "REGULAR" ||
                            wf.marketState === "OPEN"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : "bg-red-500/10 text-red-400 border border-red-500/20"
                          }`}
                        >
                          {wf.marketState}
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="p-4 text-sm border-b border-zinc-800 last:border-b-0 text-[0.85em] text-zinc-500">
                      {wf.stopLoss && (
                        <div
                          title={getStopLossTooltip(
                            wf.currentPrice,
                            wf.stopLoss,
                          )}
                          className="cursor-help"
                        >
                          Stop: ${wf.stopLoss.toFixed(2)}
                        </div>
                      )}
                      {wf.trailingStopPercent && (
                        <div
                          title={getTrailingStopTooltip(
                            wf.currentPrice,
                            wf.trailingStopPercent,
                            wf.peakPrice,
                          )}
                          className="cursor-help"
                        >
                          Trail: {wf.trailingStopPercent}%
                        </div>
                      )}
                      {!wf.stopLoss && !wf.trailingStopPercent && "-"}
                    </td>
                    <td className="p-4 text-sm border-b border-zinc-800 last:border-b-0">
                      {wf.currentPrice ? `$${wf.currentPrice.toFixed(2)}` : "-"}
                    </td>
                    <td className="p-4 text-sm border-b border-zinc-800 last:border-b-0">
                      {new Date(wf.startTime).toLocaleString()}
                    </td>
                    <td
                      className="p-4 text-sm border-b border-zinc-800 last:border-b-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {wf.status === "RUNNING" && (
                        <button
                          className="px-3 py-1.5 text-xs font-medium rounded-md border border-red-500/30 bg-black/20 text-red-300 cursor-pointer transition-all hover:bg-red-500/10 hover:border-red-500 hover:text-red-500"
                          onClick={() => handleStop(wf.workflowId)}
                        >
                          Stop
                        </button>
                      )}
                    </td>
                  </tr>
                  {expandedRow === wf.workflowId && (
                    <tr>
                      <td colSpan={8}>
                        <WatchDetail workflowId={wf.workflowId} />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
