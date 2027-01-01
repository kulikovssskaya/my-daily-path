"use client";

import * as React from "react";
import {
  Sparkles,
  Loader2,
  Settings2,
  Star,
  ChevronRight,
} from "lucide-react";
import { useEnglishStore } from "@/stores/englishStore";
import { postAI } from "@/lib/aiClient";
import type { EnglishVocabDrop } from "@/lib/ai/schemas";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatStrip } from "@/components/ui/stat-strip";
import { Progress } from "@/components/ui/progress";
import { useMounted } from "@/hooks/useMounted";
import { ENGLISH_CATEGORY_LABELS } from "@/lib/englishConstants";
import { todayDateKey } from "@/lib/englishSrs";
import { FlashcardPanel } from "./FlashcardPanel";
import { QuizPanel } from "./QuizPanel";
import { FinalReviewPanel } from "./FinalReviewPanel";
import type { EnglishVocabWord } from "@/types";
import { cn } from "@/lib/utils";
import { collectKnownTerms } from "@/lib/englishVocabMix";

function StatsBar() {
  const stats = useEnglishStore((s) => s.stats);
  // A streak is alive only if the last session was today or yesterday.
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const alive = (stats.lastStudyDate ?? "") >= todayDateKey(yesterday);
  return (
    <StatStrip
      stats={[
        { label: "Day streak", value: String(alive ? stats.streak : 0) },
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

function WordCard({
  word,
  selected,
  onToggle,
}: {
  word: EnglishVocabWord;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        "w-full rounded-xl border p-3 text-left transition-colors",
        selected
          ? "border-primary bg-primary/5 ring-1 ring-primary"
          : "hover:bg-muted/50"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{word.term}</p>
          <p className="text-sm text-muted-foreground">{word.translationRu}</p>
        </div>
        <Star
          className={cn(
            "size-4 shrink-0",
            selected ? "fill-primary text-primary" : "text-muted-foreground"
          )}
        />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{word.definition}</p>
      <p className="mt-1 text-xs italic">&ldquo;{word.example}&rdquo;</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">
          {ENGLISH_CATEGORY_LABELS[word.category]}
        </span>
        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">
          {word.difficulty}
        </span>
      </div>
    </button>
  );
}

function VocabularyDropPanel() {
  const settings = useEnglishStore((s) => s.settings);
  const vocabulary = useEnglishStore((s) => s.vocabulary);
  const history = useEnglishStore((s) => s.history);
  const activeSession = useEnglishStore((s) => s.activeSession);
  const applyVocabDrop = useEnglishStore((s) => s.applyVocabDrop);
  const toggleSelectWord = useEnglishStore((s) => s.toggleSelectWord);
  const confirmSelection = useEnglishStore((s) => s.confirmSelection);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [selectError, setSelectError] = React.useState<string | null>(null);
  const [builtIn, setBuiltIn] = React.useState(false);
  const [syncHint, setSyncHint] = React.useState(false);

  const dropWords = (activeSession?.dropWordIds ?? [])
    .map((id) => vocabulary.find((w) => w.id === id))
    .filter(Boolean) as EnglishVocabWord[];

  const selectedCount = activeSession?.selectedWordIds.length ?? 0;

  const generateDrop = async () => {
    setLoading(true);
    setError(null);
    setSyncHint(false);
    try {
      const res = await postAI<{
        data: EnglishVocabDrop;
        needsKey?: boolean;
        usedFallback?: boolean;
      }>("/api/ai/english-vocab", {
        poolSize: Math.max(20, settings.dropPoolSize || 20),
        level: settings.level,
        knownTerms: collectKnownTerms(vocabulary, history),
      });
      applyVocabDrop(res.data);
      setBuiltIn(Boolean(res.usedFallback));
      if (res.needsKey) {
        setSyncHint(true);
        window.dispatchEvent(new Event("mdp-open-sync-setup"));
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not generate vocabulary.";
      setError(msg);
      if (/sync code|needsKey/i.test(msg)) {
        setSyncHint(true);
        window.dispatchEvent(new Event("mdp-open-sync-setup"));
      }
    } finally {
      setLoading(false);
    }
  };

  const onConfirm = () => {
    const r = confirmSelection();
    if (!r.ok) setSelectError(r.error ?? "Selection error");
    else setSelectError(null);
  };

  if (!activeSession || activeSession.phase === "select") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Choose words</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {dropWords.length === 0 ? (
            <Button onClick={generateDrop} disabled={loading}>
              {loading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              Get today&apos;s words
            </Button>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">
                  Selected {selectedCount} / {settings.dailyWordCount}
                </p>
                <Progress
                  value={
                    settings.dailyWordCount > 0
                      ? (selectedCount / settings.dailyWordCount) * 100
                      : 0
                  }
                  className="max-w-[120px]"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {dropWords.map((w) => (
                  <WordCard
                    key={w.id}
                    word={w}
                    selected={activeSession?.selectedWordIds.includes(w.id) ?? false}
                    onToggle={() => toggleSelectWord(w.id)}
                  />
                ))}
              </div>
              {selectError && (
                <p className="text-sm text-destructive">{selectError}</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button onClick={onConfirm} disabled={selectedCount !== settings.dailyWordCount}>
                  Start
                  <ChevronRight className="size-4" />
                </Button>
                <Button variant="outline" onClick={generateDrop} disabled={loading}>
  Other words
                </Button>
              </div>
            </>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          {builtIn && !syncHint && (
            <p className="text-sm text-muted-foreground">
              AI is not available now. These words come from a built-in list.
            </p>
          )}
          {syncHint && (
            <p className="text-sm text-amber-700 dark:text-amber-400">
              Turn on sync to get fresh words. These come from a built-in list.
            </p>
          )}
        </CardContent>
      </Card>
    );
  }

  return null;
}

function SessionCompletePanel() {
  const session = useEnglishStore((s) => s.activeSession);
  const resetTodaySession = useEnglishStore((s) => s.resetTodaySession);
  if (!session || session.phase !== "complete") return null;

  const wordCount = session.selectedWordIds.length;
  const reviewCorrect = Object.values(session.reviewAnswers ?? {}).filter(Boolean).length;

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardHeader>
        <CardTitle className="text-base">Done</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-3xl font-bold">{session.finalScore ?? 0}%</p>
        <p className="text-sm text-muted-foreground">
          Final review {reviewCorrect}/{wordCount}
        </p>
        <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
          {(session.recommendations ?? []).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <Button onClick={resetTodaySession}>Close</Button>
      </CardContent>
    </Card>
  );
}

function PhaseSteps() {
  const phase = useEnglishStore((s) => s.activeSession?.phase);
  const steps = [
    { key: "select", label: "Vocabulary" },
    { key: "flashcards", label: "Study list" },
    { key: "quiz", label: "Practice" },
    { key: "review", label: "Final test" },
    { key: "complete", label: "Done" },
  ];
  const idx = steps.findIndex((s) => s.key === phase);

  return (
    <div className="flex flex-wrap gap-2 text-xs">
      {steps.map((s, i) => (
        <span
          key={s.key}
          className={cn(
            "rounded-full px-2.5 py-1",
            i <= idx ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
          )}
        >
          {s.label}
        </span>
      ))}
    </div>
  );
}

export function EnglishWorkspace() {
  const mounted = useMounted();
  const phase = useEnglishStore((s) => s.activeSession?.phase);
  const activeSession = useEnglishStore((s) => s.activeSession);
  const history = useEnglishStore((s) => s.history);
  const ensureHistoryBackfill = useEnglishStore((s) => s.ensureHistoryBackfill);
  const expireStaleSession = useEnglishStore((s) => s.expireStaleSession);
  const today = todayDateKey();

  React.useEffect(() => {
    expireStaleSession();
    ensureHistoryBackfill();
  }, [ensureHistoryBackfill, expireStaleSession]);

  if (!mounted) {
    return <div className="h-64 animate-pulse rounded-2xl bg-card" />;
  }

  const todayDone = history.some((h) => h.dateKey === today);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <StatsBar />
        <SettingsPanel />
      </div>

      {todayDone && !activeSession && (
        <p className="text-sm text-positive">Today&apos;s session is done.</p>
      )}

      {activeSession && <PhaseSteps />}

      <VocabularyDropPanel />

      {phase === "flashcards" && <FlashcardPanel />}

      {phase === "quiz" && <QuizPanel />}

      {phase === "review" && <FinalReviewPanel />}

      <SessionCompletePanel />

      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Recent sessions</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {history.slice(0, 7).map((h) => (
                <li
                  key={h.id}
                  className="flex justify-between border-b border-border/50 py-2 last:border-0"
                >
                  <span>{h.dateKey}</span>
                  <span className="font-medium">{h.finalScore}%</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
