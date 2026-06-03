import type { DashboardResponse } from "@/lib/types";
import { createFallbackDashboard } from "@/lib/fallback";

let dashboardCache: DashboardResponse | null = null;

export function getDashboardCacheSnapshot() {
  return dashboardCache;
}

export function getDashboardCache() {
  if (!dashboardCache) {
    dashboardCache = createFallbackDashboard();
  }

  return dashboardCache;
}

export function setDashboardCache(dashboard: DashboardResponse) {
  dashboardCache = dashboard;
  return dashboardCache;
}
