"use client";

import * as React from "react";
import {
  computeApplicationFunnel,
  WEEKLY_TARGET,
  type FunnelRow,
} from "@/lib/applicationFunnel";
import type { JobApplication } from "@/types";
import { BarChart } from "@/components/ui/bar-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatStrip } from "@/components/ui/stat-strip";

const pct = (v: number) => `${v.toFixed(v > 0 && v < 10 ? 1 : 0)}%`;

function FunnelTable({ rows, title }: { rows: FunnelRow[]; title: string }) {
  if (rows.length === 0) return null;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th className="py-1.5 pr-2 font-medium">{title}</th>
            <th className="px-2 py-1.5 text-right font-medium">Sent</th>
            <th className="px-2 py-1.5 text-right font-medium">Invited</th>
            <th className="px-2 py-1.5 text-right font-medium">Rejected</th>
            <th className="py-1.5 pl-2 text-right font-medium">Invite rate</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b last:border-0">
              <td className="py-1.5 pr-2">{r.label}</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{r.sent}</td>
              <td className="px-2 py-1.5 text-right font-medium tabular-nums text-positive">
                {r.invited}
              </td>
              <td className="px-2 py-1.5 text-right tabular-nums">{r.rejected}</td>
              <td className="py-1.5 pl-2 text-right tabular-nums">{pct(r.inviteRate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ApplicationsOverview({ applications }: { applications: JobApplication[] }) {
  const f = React.useMemo(() => computeApplicationFunnel(applications), [applications]);
  const thisWeek = f.weeks[f.weeks.length - 1]?.sent ?? 0;

  return (
    <div className="space-y-6">
      <StatStrip
        stats={[
          { label: "Sent", value: String(f.total.sent) },
          { label: "Invited", value: String(f.total.invited), note: pct(f.total.inviteRate) },
          { label: "Got a reply", value: pct(f.total.replyRate) },
          { label: "This week", value: `${thisWeek}/${WEEKLY_TARGET}` },
        ]}
      />

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
          <CardTitle className="text-base">Sent by week</CardTitle>
          <div className="flex gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-sm bg-positive" /> Invited
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 border-t border-dashed border-foreground/50" /> Goal
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <BarChart
            height={120}
            target={WEEKLY_TARGET}
            data={f.weeks.map((w) => ({
              key: w.key,
              label: w.label,
              value: w.sent,
              part: w.invited,
              title: `${w.label}: ${w.sent} sent, ${w.invited} invited`,
            }))}
          />
        </CardContent>
      </Card>

      {f.byChannel.length > 0 ? (
        <Card>
          <CardContent className="grid gap-x-10 gap-y-6 pt-5 lg:grid-cols-2">
            <FunnelTable rows={f.byChannel} title="Channel" />
            <FunnelTable rows={f.byResume} title="hh.ru resume" />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
