"use client";

import * as React from "react";
import { LayoutGrid, List, Search } from "lucide-react";
import { useCareerStore } from "@/stores/careerStore";
import { filterApplications, STATUS_LABELS_RU, TRACKER_STATUSES } from "@/lib/jobAnalytics";
import type { ApplicationStatus } from "@/types";
import { JobAddForm } from "./JobAddForm";
import { JobStatsWidget } from "./JobStatsWidget";
import { JobKanbanBoard } from "./JobKanbanBoard";
import { JobRemindersBanner } from "./JobRemindersBanner";
import { MonitorSyncCard } from "./MonitorSyncCard";

export function JobTrackerDashboard() {
  const applications = useCareerStore((s) => s.applications);
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<ApplicationStatus | "all">("all");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [view, setView] = React.useState<"kanban" | "table">("table");

  const hasDateRange = Boolean(dateFrom || dateTo);

  const filtered = React.useMemo(
    () =>
      filterApplications(applications, query, statusFilter, {
        from: dateFrom,
        to: dateTo,
      }),
    [applications, query, statusFilter, dateFrom, dateTo]
  );

  const clearDates = () => {
    setDateFrom("");
    setDateTo("");
  };

  return (
    <div className="space-y-6">
      <JobAddForm />

      <JobStatsWidget applications={applications} />

      <JobRemindersBanner />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search…"
              className="w-40 rounded-md border bg-background py-1.5 pl-8 pr-2 text-sm sm:w-52"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => setDateFrom(e.target.value)}
              title="From date"
              aria-label="From date"
              className="rounded-md border bg-background px-2 py-1.5 text-sm"
            />
            <span className="text-xs text-muted-foreground">–</span>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => setDateTo(e.target.value)}
              title="To date"
              aria-label="To date"
              className="rounded-md border bg-background px-2 py-1.5 text-sm"
            />
            {hasDateRange ? (
              <button
                type="button"
                onClick={clearDates}
                className="rounded-md border px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                Clear dates
              </button>
            ) : null}
          </div>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as ApplicationStatus | "all")
            }
            className="rounded-md border bg-background px-2 py-1.5 text-sm"
          >
            <option value="all">All</option>
            {TRACKER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS_RU[s]}
              </option>
            ))}
          </select>
          <div className="flex rounded-md border p-0.5">
            <button
              type="button"
              onClick={() => setView("table")}
              className={`rounded px-2 py-1 ${view === "table" ? "bg-muted" : ""}`}
              title="Список"
            >
              <List className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setView("kanban")}
              className={`rounded px-2 py-1 ${view === "kanban" ? "bg-muted" : ""}`}
              title="Колонки"
            >
              <LayoutGrid className="size-3.5" />
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
            {applications.length === 0
              ? "Nothing yet. Paste a link above, or tap “Sent” in the bot."
              : "No matches"}
          </p>
        ) : (
          <JobKanbanBoard applications={filtered} view={view} />
        )}
      </div>

      <MonitorSyncCard />
    </div>
  );
}
