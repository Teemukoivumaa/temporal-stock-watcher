import { NextRequest, NextResponse } from "next/server";
import { getClient } from "temporal-worker";
import { getStatusQuery } from "temporal-worker";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const statusFilter = req.nextUrl.searchParams.get("status") || "Running";

  const stream = new ReadableStream({
    async start(controller) {
      const client = await getClient();
      const encoder = new TextEncoder();

      const sendUpdate = async () => {
        try {
          const workflows: any[] = [];
          let query = 'ExecutionStatus="Running"';

          if (statusFilter !== "All") {
            query = `ExecutionStatus="${statusFilter}"`;
          }

          // Note: Listing efficiently in a tight loop isn't production-ideal for thousands of workflows,
          // but for this demo it works to simulate push updates.
          for await (const wf of client.workflow.list({ query })) {
            if (workflows.length >= 20) break;

            let currentPrice = null;
            let targetPrice = null;
            let marketState = null;
            let peakPrice = null;
            let stopLoss = null;
            let trailingStopPercent = null;

            if (wf.status.name === "RUNNING") {
              try {
                const handle = client.workflow.getHandle(wf.workflowId);
                const status = await handle.query(getStatusQuery);
                currentPrice = status.currentPrice;
                targetPrice = status.targetPrice;
                marketState = status.marketState;
                peakPrice = status.peakPrice;
                stopLoss = status.stopLoss;
                trailingStopPercent = status.trailingStopPercent;
              } catch (e) {
                // ignore
              }
            }

            workflows.push({
              workflowId: wf.workflowId,
              status: wf.status.name,
              type: wf.type,
              startTime: wf.startTime,
              currentPrice,
              targetPrice,
              marketState,
              peakPrice,
              stopLoss,
              trailingStopPercent,
            });
          }

          if (req.signal.aborted) return;

          const data = JSON.stringify(workflows);
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
        } catch (error) {
          // If the stream is closed, ignore error
          if (req.signal.aborted) return;
          console.error("SSE Error:", error);
          try {
            controller.error(error);
          } catch (e) {}
        }
      };

      // Send initial data
      await sendUpdate();

      // Poll loop
      const interval = setInterval(sendUpdate, 2000);

      // Clean up on close (note: this API is experimental in some Next.js versions but standard in App Router)
      req.signal.addEventListener("abort", () => {
        clearInterval(interval);
        controller.close();
      });
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
