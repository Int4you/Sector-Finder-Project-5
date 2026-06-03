import { NextResponse } from "next/server";
import { refreshDashboard } from "@/lib/dashboard-service";

export const dynamic = "force-dynamic";

export async function POST() {
  const dashboard = await refreshDashboard();
  return NextResponse.json(dashboard);
}
