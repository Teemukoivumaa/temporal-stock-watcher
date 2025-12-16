import { useState } from "react";
import { mutate } from "swr";
import { toast } from "sonner";
import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function StartWatchForm() {
  const [symbol, setSymbol] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [trailingStop, setTrailingStop] = useState("");
  const [tradeQuantity, setTradeQuantity] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol || !targetPrice) return;

    try {
      const res = await fetch("/api/watch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: symbol.toUpperCase(),
          targetPrice,
          stopLoss: stopLoss || undefined,
          trailingStopPercent: trailingStop || undefined,
          tradeQuantity: tradeQuantity || undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed to start watch");

      setSymbol("");
      setTargetPrice("");
      setStopLoss("");
      setTrailingStop("");
      setTradeQuantity("");
      mutate(
        (key: string) =>
          typeof key === "string" && key.startsWith("/api/watches"),
      );
    } catch (error) {
      console.error(error);
      toast.error("Failed to start watch");
    }
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Start New Watch</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="symbol">Stock Symbol</Label>
            <Input
              type="text"
              id="symbol"
              value={symbol}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setSymbol(e.target.value)
              }
              placeholder="e.g. AAPL"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="targetPrice">Target Price ($)</Label>
            <Input
              type="number"
              id="targetPrice"
              value={targetPrice}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setTargetPrice(e.target.value)
              }
              placeholder="e.g. 150.00"
              step="0.01"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="stopLoss">
                Stop Loss ($){" "}
                <span className="text-xs text-zinc-600">(Optional)</span>
              </Label>
              <Input
                type="number"
                id="stopLoss"
                value={stopLoss}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setStopLoss(e.target.value)
                }
                placeholder="e.g. 140.00"
                step="0.01"
              />
              <p className="text-xs text-zinc-500">
                Stops if price drops below this value
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="trailingStop">
                Trailing Stop (%){" "}
                <span className="text-xs text-zinc-600">(Optional)</span>
              </Label>
              <Input
                type="number"
                id="trailingStop"
                value={trailingStop}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setTrailingStop(e.target.value)
                }
                placeholder="e.g. 5"
                step="0.1"
              />
              <p className="text-xs text-zinc-500">
                Stops if price drops % from peak
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="tradeQuantity">
              Trade Quantity{" "}
              <span className="text-xs text-zinc-600">(Optional)</span>
            </Label>
            <Input
              type="number"
              id="tradeQuantity"
              value={tradeQuantity}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setTradeQuantity(e.target.value)
              }
              placeholder="e.g. 10"
              step="1"
              min="1"
            />
            <p className="text-xs text-zinc-500">
              If set, requires approval before executing trade
            </p>
          </div>

          <Button type="submit" className="w-full">
            Start Watching
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
