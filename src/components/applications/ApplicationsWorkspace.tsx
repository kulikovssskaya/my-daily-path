"use client";

import * as React from "react";
import { JobTrackerDashboard } from "@/components/career/JobTrackerDashboard";
import { useMounted } from "@/hooks/useMounted";
import { useCareerStore } from "@/stores/careerStore";

export function ApplicationsWorkspace() {
  const mounted = useMounted();
  const dedupe = useCareerStore((s) => s.dedupeApplications);

  React.useEffect(() => {
    if (mounted) dedupe();
  }, [mounted, dedupe]);

  if (!mounted) {
    return <div className="h-64 animate-pulse rounded-2xl bg-card" />;
  }
  return <JobTrackerDashboard />;
}
