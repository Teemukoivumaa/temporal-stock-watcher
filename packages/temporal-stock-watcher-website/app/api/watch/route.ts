import { NextRequest, NextResponse } from "next/server";
import { getClient, taskQueueName } from "temporal-worker";
import { prisma } from "../../lib/prisma";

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

    // 1. Create in DB
    const watch = await prisma.stockWatch.create({
      data: {
        symbol,
        targetPrice: Number(targetPrice),
        status: "ACTIVE",
        stopLoss: stopLoss ? Number(stopLoss) : null,
        trailingStopPercent: trailingStopPercent ? Number(trailingStopPercent) : null,
        tradeQuantity: tradeQuantity ? Number(tradeQuantity) : null,
      },
    });

    // 2. Ensure Schedule Exists (Idempotent)
    try {
      const client = await getClient();
      const scheduleId = 'poll-active-watches-schedule';
      
      try {
           await client.schedule.getHandle(scheduleId).describe();
           // Exists
      } catch (e) {
           await client.schedule.create({
              scheduleId,
              spec: {
                  intervals: [{ every: '1m' }],
              },
              action: {
                  type: 'startWorkflow',
                  workflowType: 'pollActiveWatchesWorkflow',
                  args: [],
                  taskQueue: taskQueueName,
              },
           });
           console.log("Master Schedule created.");
      }
    } catch (schedError) {
        console.error("Failed to ensure schedule exists:", schedError);
        // Don't fail the request, just log. 
        // User might need to run setup script if this fails consistently.
    }

    // Return the DB ID as workflowId for frontend compatibility
    return NextResponse.json({ workflowId: watch.id });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to create watch" },
      { status: 500 },
    );
  }
}
