import { DashboardClient } from "@/components/dashboard-client";
import { getDashboardCache } from "@/lib/cache";

export const dynamic = "force-dynamic";

export default function ToolPage() {
  const initialDashboard = getDashboardCache();

  return <DashboardClient initialDashboard={initialDashboard} />;
}
