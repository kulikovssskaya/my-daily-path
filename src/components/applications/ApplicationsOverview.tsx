"use client";

import * as React from "react";
import { CalendarCheck, ExternalLink, MessageSquareReply, Send, Target } from "lucide-react";
import {
  computeApplicationFunnel,
  NO_ANSWER_DAYS,
  WEEKLY_TARGET,
  type FunnelRow,
} from "@/lib/applicationFunnel";
import type { JobApplication } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const pct = (v: number) => `${v.toFixed(v > 0 && v < 10 ? 1 : 0)}%`;

function Tile({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <div className="text-xl font-semibold leading-none tabular-nums">{value}</div>
          <div className="mt-1 truncate text-xs text-muted-foreground">{label}</div>
          {hint ? <div className="truncate text-[11px] text-muted-foreground/80">{hint}</div> : null}
        </div>
      </CardContent>
    </Card>
  );
}

function FunnelTable({ rows, title }: { rows: FunnelRow[]; title: string }) {
  if (rows.length === 0) return null;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th className="py-1.5 pr-2 font-medium">{title}</th>
            <th className="px-2 py-1.5 text-right font-medium">Отклики</th>
            <th className="px-2 py-1.5 text-right font-medium">Приглаш.</th>
            <th className="px-2 py-1.5 text-right font-medium">Отказ</th>
            <th className="px-2 py-1.5 text-right font-medium" title={`Без ответа ${NO_ANSWER_DAYS}+ дней`}>
              Тишина
            </th>
            <th className="px-2 py-1.5 text-right font-medium">Ждём</th>
            <th className="py-1.5 pl-2 text-right font-medium">% приглаш.</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b last:border-0">
              <td className="py-1.5 pr-2">{r.label}</td>
              <td className="px-2 py-1.5 text-right tabular-nums">{r.sent}</td>
              <td className="px-2 py-1.5 text-right font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                {r.invited}
              </td>
              <td className="px-2 py-1.5 text-right tabular-nums">{r.rejected}</td>
              <td className="px-2 py-1.5 text-right tabular-nums text-muted-foreground">{r.noAnswer}</td>
              <td className="px-2 py-1.5 text-right tabular-nums text-muted-foreground">{r.waiting}</td>
              <td className="py-1.5 pl-2 text-right tabular-nums">{pct(r.inviteRate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function WeeklyChart({
  weeks,
}: {
  weeks: { key: string; label: string; sent: number; invited: number }[];
}) {
  const max = Math.max(WEEKLY_TARGET, ...weeks.map((w) => w.sent));
  const h = 120;
  const targetY = h - (WEEKLY_TARGET / max) * h;
  return (
    <div>
      <div className="relative" style={{ height: h }}>
        <div
          className="pointer-events-none absolute inset-x-0 border-t border-dashed border-muted-foreground/40"
          style={{ top: targetY }}
        >
          <span className="absolute -top-4 right-0 text-[10px] text-muted-foreground">
            цель {WEEKLY_TARGET}
          </span>
        </div>
        <div className="flex h-full items-end gap-2">
          {weeks.map((w) => (
            <div
              key={w.key}
              className="flex h-full flex-1 flex-col items-center justify-end"
              title={`${w.label}: ${w.sent} откликов, ${w.invited} приглашений`}
            >
              <span className="mb-0.5 text-[10px] tabular-nums text-muted-foreground">
                {w.sent || ""}
              </span>
              <div
                className="relative w-full overflow-hidden rounded-t bg-primary/70"
                style={{ height: `${(w.sent / max) * h}px`, minHeight: w.sent ? 3 : 1 }}
              >
                <div
                  className="absolute inset-x-0 bottom-0 bg-emerald-500"
                  style={{ height: w.sent ? `${(w.invited / w.sent) * 100}%` : 0 }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex gap-2">
        {weeks.map((w) => (
          <span key={w.key} className="flex-1 truncate text-center text-[10px] text-muted-foreground">
            {w.label}
          </span>
        ))}
      </div>
      <div className="mt-2 flex gap-4 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-sm bg-primary/70" /> отклики
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block size-2 rounded-sm bg-emerald-500" /> из них приглашения
        </span>
      </div>
    </div>
  );
}

function fmtDate(app: JobApplication): string {
  const iso = (app.appliedAt ?? app.createdAt ?? "").slice(0, 10);
  if (!iso) return "";
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function ApplicationsOverview({ applications }: { applications: JobApplication[] }) {
  const f = React.useMemo(() => computeApplicationFunnel(applications), [applications]);
  const thisWeek = f.weeks[f.weeks.length - 1]?.sent ?? 0;
  const [showAllInv, setShowAllInv] = React.useState(false);
  const invitations = showAllInv ? f.invitations : f.invitations.slice(0, 8);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          icon={Send}
          label="Откликов"
          value={String(f.total.sent)}
          hint={f.firstDate ? `с ${f.firstDate.slice(8, 10)}.${f.firstDate.slice(5, 7)} · ${f.daysSearching} дн.` : undefined}
        />
        <Tile
          icon={CalendarCheck}
          label="Приглашений"
          value={String(f.total.invited)}
          hint={`${pct(f.total.inviteRate)} от откликов`}
        />
        <Tile
          icon={MessageSquareReply}
          label="Ответили"
          value={pct(f.total.replyRate)}
          hint={`отказ ${f.total.rejected} · тишина ${f.total.noAnswer}`}
        />
        <Tile
          icon={Target}
          label="Эта неделя"
          value={`${thisWeek} / ${WEEKLY_TARGET}`}
          hint="откликов / цель"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">По неделям</CardTitle>
          </CardHeader>
          <CardContent>
            <WeeklyChart weeks={f.weeks} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Где отвечают</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FunnelTable rows={f.byChannel} title="Канал" />
            <FunnelTable rows={f.byResume} title="Резюме hh" />
          </CardContent>
        </Card>
      </div>

      {f.invitations.length > 0 ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Приглашения ({f.invitations.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y text-sm">
              {invitations.map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-1.5">
                  <span className="w-14 shrink-0 text-xs tabular-nums text-muted-foreground">
                    {fmtDate(a)}
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{a.company}</span>
                    <span className="text-muted-foreground"> · {a.role}</span>
                  </span>
                  {a.resumeLabel ? (
                    <span className="hidden shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline">
                      {a.resumeLabel}
                    </span>
                  ) : null}
                  {a.url ? (
                    <a
                      href={a.url}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 text-muted-foreground hover:text-foreground"
                      title="Открыть вакансию"
                    >
                      <ExternalLink className="size-3.5" />
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
            {f.invitations.length > 8 ? (
              <button
                type="button"
                onClick={() => setShowAllInv((v) => !v)}
                className="mt-2 text-xs text-muted-foreground hover:text-foreground"
              >
                {showAllInv ? "Свернуть" : `Показать все ${f.invitations.length}`}
              </button>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
