import { NextRequest, NextResponse } from "next/server";
import { getClient } from "temporal-worker";
import {
  setTargetPriceSignal,
  getPriceQuery,
  getStatusQuery,
} from "temporal-worker";

interface RouteParams {
  params: Promise<{
    workflowId: string;
  }>;
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const { workflowId } = await params;
    const client = await getClient();
    const handle = client.workflow.getHandle(workflowId);
    await handle.terminate("User terminated via UI");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to terminate workflow" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const { workflowId } = await params;
    const body = (await req.json()) as { targetPrice?: number };
    const { targetPrice } = body;
    if (typeof targetPrice !== "number") {
      return NextResponse.json(
        { error: "Valid targetPrice is required" },
        { status: 400 },
      );
    }

    const client = await getClient();
    const handle = client.workflow.getHandle(workflowId);
    await handle.signal(setTargetPriceSignal, targetPrice);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to update target price" },
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { workflowId } = await params;
    const client = await getClient();
    const handle = client.workflow.getHandle(workflowId);
    const data = await handle.query(getStatusQuery);

    return NextResponse.json(data);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to get workflow data" },
      { status: 500 },
    );
  }
}
