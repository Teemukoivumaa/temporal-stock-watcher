import { NextRequest, NextResponse } from "next/server";
import { getClient } from "@/utils/temporal-client";
import { approveTradeSignal } from "temporal-worker";

interface RouteParams {
  params: Promise<{
    workflowId: string;
  }>;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const { workflowId } = await params;
    const client = await getClient();
    const handle = client.workflow.getHandle(workflowId);
    await handle.signal(approveTradeSignal);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to approve trade" },
      { status: 500 },
    );
  }
}
