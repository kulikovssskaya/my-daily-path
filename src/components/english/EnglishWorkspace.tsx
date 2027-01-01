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
import { countUniqueStudiedWords } from "@/lib/englishStats";
import { lessonStreak, nextLessonType } from "@/lib/englishLessons";
import { cn } from "@/lib/utils";
import type { EnglishLessonType } from "@/types";

function StatsBar() {
  const averageScore = useEnglishStore((s) => s.stats.averageScore);
  const history = useEnglishStore((s) => s.history);
  const activities = useEnglishStore((s) => s.activities);
  const vocabulary = useEnglishStore((s) => s.vocabulary);
  const srs = useEnglishStore((s) => s.srs);

  // Words from sessions plus phrases saved in Video and Talk.
  const words = countUniqueStudiedWords(
    [...history, { wordIds: Object.keys(srs) }],
    vocabulary
  );
  const count = (type: EnglishLessonType) => activities.filter((a) => a.type === type).length;

  return (
    <StatStrip
      stats={[
        {
          label: "Day streak",
          value: String(lessonStreak([...history, ...activities].map((x) => x.dateKey))),
        },
        { label: "Words", value: String(words) },
        { label: "Videos", value: String(count("video")) },
        { label: "Talks", value: String(count("talk")) },
        { label: "Word test score", value: `${averageScore}%` },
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

const LESSON_TITLES: Record<EnglishLessonType, string> = {
  words: "Words",
  video: "Video",
  talk: "Talk",
};

const LESSON_ORDER: EnglishLessonType[] = ["words", "video", "talk"];

function LessonCards() {
  const history = useEnglishStore((s) => s.history);
  const activities = useEnglishStore((s) => s.activities);
  const session = useEnglishStore((s) => s.activeSession);

  const inProgress = Boolean(session && session.phase !== "complete");
  const next = inProgress ? "words" : nextLessonType(history, activities);
  const today = todayDateKey();
  const todayDone = [...history, ...activities].some((x) => x.dateKey === today);
  // One lesson a day: when it is done, nothing is highlighted any more.
  const current = todayDone && !inProgress ? null : next;
  return (
    <div className="space-y-3">
      <h2 className="font-medium">
        {current
          ? `Today: ${LESSON_TITLES[current]}`
          : `Done for today. Tomorrow: ${LESSON_TITLES[next]}`}
      </h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {LESSON_ORDER.map((id) => (
          <Link
            key={id}
            href={`/english/${id}`}
            className={cn(
              "flex items-baseline justify-between gap-2 rounded-2xl p-5",
              id === current
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "bg-card hover:bg-accent"
            )}
          >
            <h3 className="text-lg font-semibold tracking-tight">{LESSON_TITLES[id]}</h3>
            {id === current ? (
              <span className="text-sm">{inProgress ? "Continue" : "Start"}</span>
            ) : null}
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
