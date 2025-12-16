import { useState } from "react";
import useSWR from "swr";
import { LineChart, Line, YAxis, ResponsiveContainer } from "recharts";
import { fetcher } from "../utils/fetcher";
import { getStopLossTooltip, getTrailingStopTooltip } from "../utils/tooltips";

export function WatchCard({ workflowId }: { workflowId: string }) {
  const { data, error } = useSWR<any>(`/api/watch/${workflowId}`, fetcher);

  if (error)
    return (
      <div className="glass-card border border-zinc-800 rounded-2xl p-8 h-[200px] flex items-center justify-center">
        Error
      </div>
    );
  if (!data)
    return (
      <div className="glass-card border border-zinc-800 rounded-2xl p-8 h-[200px] flex items-center justify-center">
        Loading...
      </div>
    );

  const chartData =
    data.history?.map((h: any) => ({
      price: h.price,
    })) || [];

  return (
    <div className="glass-card border border-zinc-800 rounded-2xl p-6 flex flex-col gap-4">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="m-0 text-xl">{data.symbol || "---"}</h3>
          <div className="text-2xl font-bold mt-1">
            ${data.currentPrice?.toFixed(2) || "---"}
          </div>
        </div>
        <div className="flex gap-2 items-center">
          {data.pendingApproval && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold tracking-wide bg-gradient-to-br from-blue-400 to-purple-500 animate-pulse">
              ⏰ APPROVAL NEEDED
            </span>
          )}
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold tracking-wide ${
              data.marketState === "REGULAR" || data.marketState === "OPEN"
                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                : "bg-red-500/10 text-red-400 border border-red-500/20"
            }`}
          >
            {data.marketState || "UNKNOWN"}
          </span>
        </div>
      </div>

      <div className="h-[150px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <YAxis domain={["auto", "auto"]} hide />
            <Line
              type="monotone"
              dataKey="price"
              stroke="#58a6ff"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="flex justify-between text-sm text-zinc-500">
        <div className="flex flex-col gap-1">
          <span>Target: ${data.targetPrice?.toFixed(2)}</span>
          {data.stopLoss && (
            <span
              className="text-xs text-red-400 cursor-help"
              title={getStopLossTooltip(data.currentPrice, data.stopLoss)}
            >
              Stop: ${data.stopLoss.toFixed(2)}
            </span>
          )}
          {data.trailingStopPercent && (
            <span
              className="text-xs text-orange-400 cursor-help"
              title={getTrailingStopTooltip(
                data.currentPrice,
                data.trailingStopPercent,
                data.peakPrice,
              )}
            >
              Trail: {data.trailingStopPercent}%
            </span>
          )}
        </div>
        <span className="self-end">{data.status}</span>
      </div>
    </div>
  );
}
