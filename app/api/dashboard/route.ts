import { NextResponse } from "next/server";
import { getDashboardCache } from "@/lib/cache";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getDashboardCache());
}
