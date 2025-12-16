import { useState } from "react";
import { mutate } from "swr";
import { toast } from "sonner";
import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function CreateScheduleForm() {
  const [symbol, setSymbol] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [interval, setInterval] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: symbol.toUpperCase(),
          targetPrice,
          interval,
        }),
      });
      if (!res.ok) throw new Error("Failed to create schedule");

      setSymbol("");
      setTargetPrice("");
      setInterval("");
      mutate("/api/schedules");
    } catch (error) {
      console.error(error);
      toast.error("Failed to create schedule");
    }
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Schedule Stock Watch</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="schedSymbol">Stock Symbol</Label>
            <Input
              type="text"
              id="schedSymbol"
              value={symbol}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setSymbol(e.target.value)
              }
              placeholder="e.g. MSFT"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="schedTargetPrice">Target Price ($)</Label>
            <Input
              type="number"
              id="schedTargetPrice"
              value={targetPrice}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setTargetPrice(e.target.value)
              }
              placeholder="e.g. 300.00"
              step="0.01"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="interval">Interval (e.g. 1m, 1h)</Label>
            <Input
              type="text"
              id="interval"
              value={interval}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setInterval(e.target.value)
              }
              placeholder="e.g. 1m"
              required
            />
          </div>

          <Button type="submit" className="w-full">
            Create Schedule
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
