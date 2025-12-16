import { useState } from "react";
import useSWR, { mutate } from "swr";
import { toast } from "sonner";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { fetcher } from "../utils/fetcher";
import { TradeApproval } from "./TradeApproval";
import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function WatchDetail({ workflowId }: { workflowId: string }) {
  const { data, error } = useSWR<any>(`/api/watch/${workflowId}`, fetcher);
  const [newTarget, setNewTarget] = useState("");

  if (error)
    return <div className="p-4 text-red-400">Failed to load details</div>;
  if (!data) return <div className="p-4">Loading details...</div>;

  const chartData =
    data.history?.map((h: any) => ({
      time: new Date(h.timestamp).toLocaleTimeString(),
      price: h.price,
    })) || [];

  const handleUpdate = async () => {
    if (!newTarget) return;
    try {
      await fetch(`/api/watch/${workflowId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetPrice: newTarget }),
      });
      setNewTarget("");
      mutate(`/api/watch/${workflowId}`);
      toast.success("Target price updated");
    } catch (e) {
      toast.error("Failed to update target");
    }
  };

  return (
    <div className="p-4 bg-black/20 rounded-md">
      {data.pendingApproval && data.tradeQuantity && (
        <TradeApproval
          workflowId={workflowId}
          symbol={data.symbol}
          currentPrice={data.currentPrice}
          tradeQuantity={data.tradeQuantity}
        />
      )}

      <h3 className="mb-4">Price History</h3>
      <div className="h-80">
        <ResponsiveContainer>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#30363d" />
            <XAxis dataKey="time" stroke="#8b949e" fontSize={12} />
            <YAxis stroke="#8b949e" fontSize={12} domain={["auto", "auto"]} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#161b22",
                borderColor: "#30363d",
                color: "#f0f6fc",
              }}
              itemStyle={{ color: "#58a6ff" }}
            />
            <Line
              type="monotone"
              dataKey="price"
              stroke="#58a6ff"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 flex gap-4 items-center">
        <Input
          type="number"
          value={newTarget}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setNewTarget(e.target.value)
          }
          placeholder="New Target Price"
          className="w-52"
        />
        <Button variant="outline" size="sm" onClick={handleUpdate}>
          Update Target
        </Button>
      </div>
    </div>
  );
}
