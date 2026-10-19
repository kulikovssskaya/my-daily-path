import type { JobApplication, JobSource } from "@/types";
import { daysSinceApplied } from "@/lib/jobAnalytics";

/**
 * Воронка поиска работы для страницы Applications.
 *
 * Определения:
 * - sent: всё, куда реально ушёл отклик (applied / interview / rejected / ignored / offer);
 * - invited: работодатель позвал (interview / offer). На hh это статус «Собеседование»;
 * - rejected: работодатель отказал;
 * - noAnswer: отклик висит без ответа NO_ANSWER_DAYS+ дней, либо помечен ignored;
 * - waiting: отклик моложе NO_ANSWER_DAYS дней, ответа пока нет.
 */
export const NO_ANSWER_DAYS = 14;
export const WEEKLY_TARGET = 15;

export type Channel = "hh" | "telegram" | "linkedin" | "boards";

export const CHANNEL_LABELS: Record<Channel, string> = {
  hh: "hh.ru",
  telegram: "Telegram",
  linkedin: "LinkedIn",
  boards: "Сайты и борды",
};

export function channelOf(source?: JobSource): Channel {
  if (source === "hh.ru") return "hh";
  if (source === "telegram") return "telegram";
  if (source === "linkedin") return "linkedin";
  return "boards";
}

export interface FunnelRow {
  key: string;
  label: string;
  sent: number;
  invited: number;
  rejected: number;
  noAnswer: number;
  waiting: number;
  /** invited / sent, % */
  inviteRate: number;
  /** (invited + rejected) / sent, % */
  replyRate: number;
}

export interface WeekCount {
  key: string;
  label: string;
  sent: number;
  invited: number;
}

export interface ApplicationFunnel {
  total: FunnelRow;
  byChannel: FunnelRow[];
  byResume: FunnelRow[];
  weeks: WeekCount[];
  invitations: JobApplication[];
  firstDate: string | null;
  daysSearching: number;
}

const SENT = new Set(["applied", "interview", "rejected", "ignored", "offer"]);

function emptyRow(key: string, label: string): FunnelRow {
  return {
    key,
    label,
    sent: 0,
    invited: 0,
    rejected: 0,
    noAnswer: 0,
    waiting: 0,
    inviteRate: 0,
    replyRate: 0,
  };
}

function add(row: FunnelRow, app: JobApplication, now: Date): void {
  row.sent += 1;
  if (app.status === "interview" || app.status === "offer") row.invited += 1;
  else if (app.status === "rejected") row.rejected += 1;
  else if (app.status === "ignored" || daysSinceApplied(app, now) >= NO_ANSWER_DAYS)
    row.noAnswer += 1;
  else row.waiting += 1;
}

function finish(row: FunnelRow): FunnelRow {
  const pct = (n: number) => (row.sent > 0 ? (n / row.sent) * 100 : 0);
  return {
    ...row,
    inviteRate: pct(row.invited),
    replyRate: pct(row.invited + row.rejected),
  };
}

function appliedDate(app: JobApplication): string {
  return (app.appliedAt ?? app.createdAt ?? "").slice(0, 10);
}

/** Понедельник недели для YYYY-MM-DD. */
export function weekStart(dateKey: string): string {
  const d = new Date(`${dateKey}T00:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7; // 0 = понедельник
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}

export function computeApplicationFunnel(
  apps: JobApplication[],
  now = new Date(),
  weeksBack = 8
): ApplicationFunnel {
  const sent = apps.filter((a) => SENT.has(a.status));
  const total = emptyRow("total", "Всего");
  const channels = new Map<Channel, FunnelRow>();
  const resumes = new Map<string, FunnelRow>();

  for (const app of sent) {
    add(total, app, now);
    const ch = channelOf(app.source);
    if (!channels.has(ch)) channels.set(ch, emptyRow(ch, CHANNEL_LABELS[ch]));
    add(channels.get(ch)!, app, now);
    if (app.resumeLabel) {
      if (!resumes.has(app.resumeLabel))
        resumes.set(app.resumeLabel, emptyRow(app.resumeLabel, app.resumeLabel));
      add(resumes.get(app.resumeLabel)!, app, now);
    }
  }

  const todayWeek = weekStart(now.toISOString().slice(0, 10));
  const weeks: WeekCount[] = [];
  for (let i = weeksBack - 1; i >= 0; i--) {
    const d = new Date(`${todayWeek}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - i * 7);
    const key = d.toISOString().slice(0, 10);
    weeks.push({
      key,
      label: d.toLocaleDateString("ru-RU", { day: "numeric", month: "short", timeZone: "UTC" }),
      sent: 0,
      invited: 0,
    });
  }
  const byWeek = new Map(weeks.map((w) => [w.key, w]));
  for (const app of sent) {
    const dk = appliedDate(app);
    if (!dk) continue;
    const w = byWeek.get(weekStart(dk));
    if (!w) continue;
    w.sent += 1;
    if (app.status === "interview" || app.status === "offer") w.invited += 1;
  }

  const dates = sent.map(appliedDate).filter(Boolean).sort();
  const firstDate = dates[0] ?? null;
  const daysSearching = firstDate
    ? Math.max(
        1,
        Math.floor((now.getTime() - new Date(`${firstDate}T00:00:00Z`).getTime()) / 86_400_000)
      )
    : 0;

  const order: Channel[] = ["hh", "telegram", "linkedin", "boards"];
  return {
    total: finish(total),
    byChannel: order.filter((c) => channels.has(c)).map((c) => finish(channels.get(c)!)),
    byResume: [...resumes.values()].map(finish).sort((a, b) => b.sent - a.sent),
    weeks,
    invitations: sent
      .filter((a) => a.status === "interview" || a.status === "offer")
      .sort((a, b) => appliedDate(b).localeCompare(appliedDate(a))),
    firstDate,
    daysSearching,
  };
}
