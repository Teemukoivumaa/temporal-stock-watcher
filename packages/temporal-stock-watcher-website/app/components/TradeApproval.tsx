import { useState, useEffect } from "react";
import { toast } from "sonner";
import { mutate } from "swr";
import React from "react";

interface TradeApprovalProps {
  workflowId: string;
  symbol: string;
  currentPrice: number;
  tradeQuantity: number;
}

export function TradeApproval({
  workflowId,
  symbol,
  currentPrice,
  tradeQuantity,
}: TradeApprovalProps) {
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes in seconds
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleApprove = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/watch/${workflowId}/approve`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Failed to approve");
      toast.success("Trade approved!");
      mutate(`/api/watch/${workflowId}`);
    } catch (error) {
      toast.error("Failed to approve trade");
      setLoading(false);
    }
  };

  const handleReject = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/watch/${workflowId}/reject`, {
        method: "POST",
      });
      if (!response.ok) throw new Error("Failed to reject");
      toast.success("Trade rejected");
      mutate(`/api/watch/${workflowId}`);
    } catch (error) {
      toast.error("Failed to reject trade");
      setLoading(false);
    }
  };

  const estimatedCost = currentPrice * tradeQuantity;
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className="p-6 bg-gradient-to-br from-blue-400/10 to-purple-500/10 border-2 border-blue-500 rounded-lg mb-4 animate-pulse">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-2xl">⏰</span>
        <h3 className="m-0 text-blue-400">Trade Approval Required</h3>
      </div>

      <div className="mb-4 leading-relaxed">
        <p className="my-2">
          <strong>Symbol:</strong> {symbol}
        </p>
        <p className="my-2">
          <strong>Quantity:</strong> {tradeQuantity} shares
        </p>
        <p className="my-2">
          <strong>Price:</strong> ${currentPrice.toFixed(2)}
        </p>
        <p className="my-2">
          <strong>Estimated Cost:</strong> ${estimatedCost.toFixed(2)}
        </p>
      </div>

      <div className="p-3 bg-black/30 rounded-md mb-4 text-center">
        <div className="text-sm text-zinc-500 mb-1">Time remaining</div>
        <div
          className={`text-2xl font-bold ${timeLeft < 60 ? "text-red-400" : "text-blue-400"}`}
        >
          {minutes}:{seconds.toString().padStart(2, "0")}
        </div>
      </div>

      <div className="flex gap-4">
        <button
          onClick={handleApprove}
          disabled={loading || timeLeft === 0}
          className="flex-1 px-6 py-3 bg-gradient-to-br from-green-600 to-green-700 text-white border-none rounded-md text-base font-bold cursor-pointer transition-all disabled:cursor-not-allowed disabled:opacity-50 hover:brightness-110"
        >
          ✓ Approve Trade
        </button>
        <button
          onClick={handleReject}
          disabled={loading || timeLeft === 0}
          className="flex-1 px-6 py-3 bg-gradient-to-br from-red-600 to-red-700 text-white border-none rounded-md text-base font-bold cursor-pointer transition-all disabled:cursor-not-allowed disabled:opacity-50 hover:brightness-110"
        >
          ✗ Reject Trade
        </button>
      </div>
    </div>
  );
}
