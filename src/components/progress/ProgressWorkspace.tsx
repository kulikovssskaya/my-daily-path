"use client";

import { useMounted } from "@/hooks/useMounted";
import { ProgressOverview, ProgressCharts } from "@/components/progress/ProgressCharts";

export function ProgressWorkspace() {
  const mounted = useMounted();
  if (!mounted) {
    return <div className="h-64 animate-pulse rounded-2xl bg-card" />;
  }

  return (
    <div className="space-y-8">
      <ProgressOverview />
      <ProgressCharts />
    </div>
  );
}
