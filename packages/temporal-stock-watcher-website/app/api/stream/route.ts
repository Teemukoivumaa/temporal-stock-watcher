import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const statusFilter = req.nextUrl.searchParams.get("status") || "Running";

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();

      const sendUpdate = async () => {
        try {
          // Map UI filter to DB status
          let where: any = {};
          if (statusFilter !== "All") {
             // If UI asks for "Running", we give ACTIVE and maybe TRIGGERED?
             // Old UI likely only showed RUNNING workflows as active.
             // Let's return ACTIVE.
             if (statusFilter === "Running") {
                 where = { status: "ACTIVE" };
             } else {
                 // Try to match other statuses if UI supports them
                 where = { status: statusFilter.toUpperCase() };
             }
          }

          const watches = await prisma.stockWatch.findMany({
              where,
              orderBy: { createdAt: 'desc' },
              take: 50 // Limit 
          });

          // Map to format expected by UI
          const workflows = watches.map(w => {
              // Serialize status to what UI expects (likely Temporal status names)
              // RUNNING, COMPLETED, FAIL??
              // We'll map ACTIVE -> RUNNING
              // STOPPED -> TERMINATED? or CANCELED?
              // COMPLETED -> COMPLETED
              // TRIGGERED -> RUNNING (technically still active/pending approval)
              
              let status = "RUNNING";
              if (w.status === "ACTIVE") status = "RUNNING";
              else if (w.status === "TRIGGERED") status = "RUNNING"; 
              else if (w.status === "COMPLETED") status = "COMPLETED";
              else if (w.status === "STOPPED") status = "TERMINATED";
              else status = w.status;

              return {
                  workflowId: w.id,
                  status: status, 
                  type: "stockWatcherWorkflow", 
                  startTime: w.createdAt,
                  currentPrice: w.currentPrice,
                  targetPrice: w.targetPrice,
                  marketState: "REGULAR", 
                  peakPrice: w.peakPrice,
                  stopLoss: w.stopLoss,
                  trailingStopPercent: w.trailingStopPercent
              };
          });

          if (req.signal.aborted) return;

          const data = JSON.stringify(workflows);
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
        } catch (error) {
          if (req.signal.aborted) return;
          console.error("SSE Error:", error);
          // Don't close controller on transient error, just log
        }
      };

      // Send initial data
      await sendUpdate();

      // Poll loop
      const interval = setInterval(sendUpdate, 2000);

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
