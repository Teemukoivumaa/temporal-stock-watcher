import { NextRequest, NextResponse } from "next/server";
import { getClient } from "temporal-worker";
import { taskQueueName } from "temporal-worker";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      symbol?: string;
      targetPrice?: number;
      stopLoss?: number;
      trailingStopPercent?: number;
      tradeQuantity?: number;
    };
    const {
      symbol,
      targetPrice,
      stopLoss,
      trailingStopPercent,
      tradeQuantity,
    } = body;
    if (!symbol || !targetPrice) {
      return NextResponse.json(
        { error: "Symbol and targetPrice are required" },
        { status: 400 },
      );
    }

    const client = await getClient();
    const handle = await client.workflow.start("stockWatcherWorkflow", {
      taskQueue: taskQueueName,
      args: [
        symbol,
        Number(targetPrice),
        false,
        stopLoss ? Number(stopLoss) : undefined,
        trailingStopPercent ? Number(trailingStopPercent) : undefined,
        tradeQuantity ? Number(tradeQuantity) : undefined,
      ],
      workflowId: `stock-watcher-${symbol}-${Date.now()}`,
    });

    return NextResponse.json({ workflowId: handle.workflowId });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to start workflow" },
      { status: 500 },
    );
  }
}
