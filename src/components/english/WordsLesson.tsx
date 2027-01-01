"use client";

import * as React from "react";
import { ArrowLeft, ChevronRight, Loader2, Sparkles, Star } from "lucide-react";
import { useEnglishStore } from "@/stores/englishStore";
import { postAI } from "@/lib/aiClient";
import type { EnglishVocabDrop } from "@/lib/ai/schemas";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ENGLISH_CATEGORY_LABELS } from "@/lib/englishConstants";
import { collectKnownTerms } from "@/lib/englishVocabMix";
import { warmupWords } from "@/lib/englishLessons";
import { cn } from "@/lib/utils";
import type { EnglishSessionPhase, EnglishVocabWord } from "@/types";
import { FinalReviewPanel } from "./FinalReviewPanel";
import { FlashcardPanel } from "./FlashcardPanel";
import { QuizPanel } from "./QuizPanel";
import { WarmupPanel } from "./WarmupPanel";

const PREVIOUS_STEP: Partial<
  Record<EnglishSessionPhase, { to: "select" | "flashcards"; label: string }>
> = {
  flashcards: { to: "select", label: "Choose other words" },
  quiz: { to: "flashcards", label: "Back to the words" },
  review: { to: "flashcards", label: "Back to the words" },
};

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

function SessionCompletePanel({ onDone }: { onDone: () => void }) {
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
        <Button
          onClick={() => {
            resetTodaySession();
            onDone();
          }}
        >
          Finish
        </Button>
      </CardContent>
    </Card>
  );
}

export function WordsLesson({ onDone }: { onDone: () => void }) {
  const backToStep = useEnglishStore((s) => s.backToStep);
  const phase = useEnglishStore((s) => s.activeSession?.phase);
  // Fixed for this visit, so the list does not change under the answer.
  const [warmup, setWarmup] = React.useState(() => {
    const s = useEnglishStore.getState();
    return s.activeSession ? [] : warmupWords(s.vocabulary, s.srs);
  });

  // Each step starts from its top, not from where the previous one was scrolled to.
  const topRef = React.useRef<HTMLDivElement>(null);
  const shownPhase = React.useRef(phase);
  React.useEffect(() => {
    if (shownPhase.current === phase) return;
    shownPhase.current = phase;
    topRef.current?.scrollIntoView({ block: "start" });
  }, [phase]);

  if (warmup.length > 0 && !phase) {
    return <WarmupPanel words={warmup} onDone={() => setWarmup([])} />;
  }
  const back = phase ? PREVIOUS_STEP[phase] : undefined;

  return (
    <div ref={topRef} className="scroll-mt-4 space-y-3">
      {back ? (
        <Button
          size="sm"
          variant="ghost"
          className="-ml-3 text-muted-foreground"
          onClick={() => backToStep(back.to)}
        >
          <ArrowLeft />
          {back.label}
        </Button>
      ) : null}
      <VocabularyDropPanel />
      {phase === "flashcards" && <FlashcardPanel />}
      {phase === "quiz" && <QuizPanel />}
      {phase === "review" && <FinalReviewPanel />}
      <SessionCompletePanel onDone={onDone} />
    </div>
  );
}
