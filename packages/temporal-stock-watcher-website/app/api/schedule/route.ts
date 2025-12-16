import { NextRequest, NextResponse } from "next/server";
import { getClient } from "temporal-worker";
import { taskQueueName } from "temporal-worker";

export async function POST(req: NextRequest) {
  try {
    const { symbol, targetPrice, interval } = (await req.json()) as any;
    if (!symbol || !targetPrice || !interval) {
      return NextResponse.json(
        { error: "Symbol, targetPrice, and interval are required" },
        { status: 400 },
      );
    }

    const client = await getClient();
    const scheduleId = `schedule-${symbol}-${Date.now()}`;

    await client.schedule.create({
      scheduleId,
      spec: {
        intervals: [{ every: interval }],
      },
      action: {
        type: "startWorkflow",
        workflowType: "stockWatcherWorkflow",
        args: [symbol, Number(targetPrice), true],
        taskQueue: taskQueueName,
      },
    });

    return NextResponse.json({ scheduleId });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to create schedule" },
      { status: 500 },
    );
  }
}
