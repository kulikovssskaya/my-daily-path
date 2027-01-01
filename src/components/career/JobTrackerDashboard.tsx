"use client";

import { useCareerStore } from "@/stores/careerStore";
import { ApplicationsOverview } from "@/components/applications/ApplicationsOverview";
import { JobAddForm } from "./JobAddForm";
import { MonitorSyncCard } from "./MonitorSyncCard";

export function JobTrackerDashboard() {
  const applications = useCareerStore((s) => s.applications);

  return (
    <div className="space-y-5">
      <ApplicationsOverview applications={applications} />
      <div className="space-y-2">
        <JobAddForm />
        <MonitorSyncCard />
      </div>
    </div>
  );
}
