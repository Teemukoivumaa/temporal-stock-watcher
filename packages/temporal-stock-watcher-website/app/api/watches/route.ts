import { NextRequest, NextResponse } from "next/server";
import { getClient } from "temporal-worker";
import { getPriceQuery, getStatusQuery } from "temporal-worker";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "Running";

    let query = "";
    if (status !== "All") {
      query = `ExecutionStatus="${status}"`;
    }

    const client = await getClient();
    const workflows = [];
    for await (const wf of client.workflow.list({ query })) {
      let currentPrice = null;
      let targetPrice = null;

      // Optimistically query running workflows for price
      if (wf.status.name === "RUNNING") {
        try {
          const handle = client.workflow.getHandle(wf.workflowId);
          // Query for status (includes price and target)
          const status = await handle.query(getStatusQuery);
          if (status) {
            currentPrice = status.currentPrice;
            targetPrice = status.targetPrice;
          }
        } catch (e) {
          // Ignore query errors
        }
      }

      workflows.push({
        workflowId: wf.workflowId,
        runId: wf.runId,
        startTime: wf.startTime,
        status: wf.status.name,
        type: wf.type,
        currentPrice,
        targetPrice,
      });
      if (workflows.length >= 20) break; // Reduce limit to 20 to avoid slow loading with queries
    }
    return NextResponse.json(workflows);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to list workflows" },
      { status: 500 },
    );
  }
}
