"use client";

import * as React from "react";
import { useScheduleStore } from "@/stores/scheduleStore";
import {
  dailyMetrics,
  weeklyLearningTrend,
  learningStreak,
  dateKey,
  learningHoursInRange,
} from "@/lib/progressAnalytics";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart } from "@/components/ui/bar-chart";
import { StatStrip } from "@/components/ui/stat-strip";

const hours = (v: number) => `${v.toFixed(1)}h`;

function daysAgoKey(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return dateKey(d);
}

export function ProgressOverview() {
  const events = useScheduleStore((s) => s.events);

  // Every range ends today: a session marked done in the future is not progress yet.
  const today = daysAgoKey(0);
  const week = learningHoursInRange(events, daysAgoKey(6), today);
  const prevWeek = learningHoursInRange(events, daysAgoKey(13), daysAgoKey(7));
  const trend = prevWeek > 0 ? Math.round(((week - prevWeek) / prevWeek) * 100) : null;

  return (
    <StatStrip
      stats={[
        { label: "Today", value: hours(learningHoursInRange(events, today, today)) },
        {
          label: "Last 7 days",
          value: hours(week),
          note: trend === null ? undefined : `${trend >= 0 ? "+" : ""}${trend}%`,
        },
        { label: "Day streak", value: String(learningStreak(events)) },
        { label: "All time", value: `${learningHoursInRange(events, "", today).toFixed(0)}h` },
      ]}
    />
  );
}

export function ProgressCharts() {
  const events = useScheduleStore((s) => s.events);
  const daily = dailyMetrics(events, 7);
  const weekly = weeklyLearningTrend(events, 8);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Learning by day</CardTitle>
        </CardHeader>
        <CardContent>
          <BarChart
            format={hours}
            data={daily.map((d) => ({ key: d.key, label: d.label, value: d.learningHours }))}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Learning by week</CardTitle>
        </CardHeader>
        <CardContent>
          <BarChart
            format={hours}
            data={weekly.map((w) => ({ key: w.weekKey, label: w.label, value: w.learningHours }))}
          />
        </CardContent>
      </Card>
    </div>
  );
}
