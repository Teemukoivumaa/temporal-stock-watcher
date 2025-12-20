import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

interface RouteParams {
  params: Promise<{
    workflowId: string;
  }>;
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const { workflowId } = await params;
    // workflowId is the DB ID
    await prisma.stockWatch.update({
        where: { id: workflowId },
        data: { status: "STOPPED" }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to stop watch" },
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

    await prisma.stockWatch.update({
        where: { id: workflowId },
        data: { targetPrice }
    });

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
    
    const watch = await prisma.stockWatch.findUnique({
        where: { id: workflowId },
        include: {
            priceHistory: {
                orderBy: { timestamp: 'asc' }
            }
        }
    });

    if (!watch) {
        return NextResponse.json({ error: "Watch not found" }, { status: 404 });
    }

    const pendingApproval = (watch.status === "TRIGGERED" && (watch.tradeQuantity || 0) > 0);

    const data = {
      symbol: watch.symbol,
      currentPrice: watch.currentPrice || 0,
      targetPrice: watch.targetPrice,
      marketState: "REGULAR", // We don't track this in DB
      peakPrice: watch.peakPrice || 0,
      stopLoss: watch.stopLoss,
      trailingStopPercent: watch.trailingStopPercent,
      history: watch.priceHistory.map(h => ({
          timestamp: h.timestamp.getTime(),
          price: h.price
      })),
      pendingApproval,
      tradeQuantity: watch.tradeQuantity
    };

    return NextResponse.json(data);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to get watch data" },
      { status: 500 },
    );
  }
}
