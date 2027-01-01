"use client";

import * as React from "react";
import Link from "next/link";
import { Settings2 } from "lucide-react";
import { useEnglishStore } from "@/stores/englishStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatStrip } from "@/components/ui/stat-strip";
import { useMounted } from "@/hooks/useMounted";
import { todayDateKey } from "@/lib/englishSrs";
import {
  ENGLISH_SITUATIONS,
  ENGLISH_VIDEOS,
  lessonStreak,
  nextLessonType,
  pickNext,
  warmupWords,
} from "@/lib/englishLessons";
import { cn } from "@/lib/utils";
import type { EnglishLessonType } from "@/types";

function StatsBar() {
  const stats = useEnglishStore((s) => s.stats);
  const history = useEnglishStore((s) => s.history);
  const activities = useEnglishStore((s) => s.activities);
  return (
    <StatStrip
      stats={[
        {
          label: "Day streak",
          value: String(lessonStreak([...history, ...activities].map((x) => x.dateKey))),
        },
        { label: "Words studied", value: String(stats.totalWordsLearned) },
        { label: "Average score", value: `${stats.averageScore}%` },
      ]}
    />
  );
}

function NumberSelect({
  value,
  options,
  onChange,
}: {
  value: number;
  options: number[];
  onChange: (v: number) => void;
}) {
  const all = options.includes(value) ? options : [...options, value].sort((a, b) => a - b);
  return (
    <select
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="rounded-lg border bg-background px-2 py-1"
    >
      {all.map((n) => (
        <option key={n} value={n}>
          {n}
        </option>
      ))}
    </select>
  );
}

function SettingsPanel() {
  const settings = useEnglishStore((s) => s.settings);
  const updateSettings = useEnglishStore((s) => s.updateSettings);
  const [open, setOpen] = React.useState(false);

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Settings2 className="size-4" />
        Settings
      </Button>
    );
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm">Settings</CardTitle>
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Close
        </Button>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <label className="flex items-center justify-between gap-6">
          Words per day
          <NumberSelect
            value={settings.dailyWordCount}
            options={[5, 10, 15]}
            onChange={(dailyWordCount) => updateSettings({ dailyWordCount })}
          />
        </label>
        <label className="flex items-center justify-between gap-6">
          Words to choose from
          <NumberSelect
            value={settings.dropPoolSize}
            options={[20, 25, 30]}
            onChange={(dropPoolSize) => updateSettings({ dropPoolSize })}
          />
        </label>
        <label className="flex items-center justify-between gap-6">
          Level
          <select
            value={settings.level}
            onChange={(e) => updateSettings({ level: e.target.value as "B1" | "B1-B2" })}
            className="rounded-lg border bg-background px-2 py-1"
          >
            <option value="B1">B1</option>
            <option value="B1-B2">B1–B2</option>
          </select>
        </label>
      </CardContent>
    </Card>
  );
}

function RecentSessions() {
  const history = useEnglishStore((s) => s.history);
  const activities = useEnglishStore((s) => s.activities);
  const rows = [
    ...history.map((h) => ({ ...h, title: "Words", result: `${h.finalScore}%` })),
    ...activities.map((a) => ({ ...a, result: a.type === "video" ? "Video" : "Talk" })),
  ]
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, 3);
  if (rows.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Recent sessions</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="text-sm">
          {rows.map((r) => (
            <li key={r.id} className="flex gap-4 border-b border-border/50 py-2 last:border-0">
              <span className="shrink-0 tabular-nums text-muted-foreground">{r.dateKey}</span>
              <span className="min-w-0 flex-1 truncate">{r.title}</span>
              <span className="shrink-0 font-medium">{r.result}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function LessonCards() {
  const history = useEnglishStore((s) => s.history);
  const activities = useEnglishStore((s) => s.activities);
  const session = useEnglishStore((s) => s.activeSession);
  const vocabulary = useEnglishStore((s) => s.vocabulary);
  const srs = useEnglishStore((s) => s.srs);

  const inProgress = Boolean(session && session.phase !== "complete");
  const next = inProgress ? "words" : nextLessonType(history, activities);
  const today = todayDateKey();
  const todayDone = [...history, ...activities].some((x) => x.dateKey === today);
  const due = warmupWords(vocabulary, srs).length;
  const video = pickNext(ENGLISH_VIDEOS, activities);

  const cards: { id: EnglishLessonType; title: string; text: string }[] = [
    {
      id: "words",
      title: "Words",
      text: inProgress ? "Not finished yet" : due > 0 ? `${due} to repeat, then new words` : "New words",
    },
    { id: "video", title: "Video", text: `${video.title}, ${video.minutes} min` },
    { id: "talk", title: "Talk", text: pickNext(ENGLISH_SITUATIONS, activities).text },
  ];

  return (
    <div className="space-y-3">
      {todayDone ? <p className="text-sm text-positive">Today&apos;s lesson is done.</p> : null}
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <Link
            key={c.id}
            href={`/english/${c.id}`}
            className={cn(
              "flex min-h-36 flex-col justify-between gap-6 rounded-2xl p-5",
              c.id === next
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "bg-card hover:bg-accent"
            )}
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold tracking-tight">{c.title}</h2>
              {c.id === next ? (
                <span className="text-sm">{inProgress ? "Continue" : "Next"}</span>
              ) : null}
            </div>
            <p className={cn("text-sm", c.id !== next && "text-muted-foreground")}>{c.text}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

/** English home: numbers, the three lessons, last sessions. */
export function EnglishWorkspace() {
  const mounted = useMounted();
  const ensureHistoryBackfill = useEnglishStore((s) => s.ensureHistoryBackfill);
  const expireStaleSession = useEnglishStore((s) => s.expireStaleSession);

  React.useEffect(() => {
    expireStaleSession();
    ensureHistoryBackfill();
  }, [ensureHistoryBackfill, expireStaleSession]);

  if (!mounted) {
    return <div className="h-64 animate-pulse rounded-2xl bg-card" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <StatsBar />
        <SettingsPanel />
      </div>
      <LessonCards />
      <RecentSessions />
    </div>
  );
}
