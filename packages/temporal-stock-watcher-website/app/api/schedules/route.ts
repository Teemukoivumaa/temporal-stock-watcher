import { NextResponse } from "next/server";
import { getClient } from "temporal-worker";

export async function GET() {
  try {
    const client = await getClient();
    const detailedSchedules = [];
    for await (const s of client.schedule.list()) {
      const handle = client.schedule.getHandle(s.scheduleId);
      const description = await handle.describe();
      detailedSchedules.push({
        scheduleId: s.scheduleId,
        interval: description.spec?.intervals?.[0]?.every || "Complex",
        action: "StockWatch",
      });
      if (detailedSchedules.length >= 50) break;
    }

    return NextResponse.json(detailedSchedules);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to list schedules" },
      { status: 500 },
    );
  }
}
