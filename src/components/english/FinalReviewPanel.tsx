"use client";

import * as React from "react";
import { ChevronRight } from "lucide-react";
import { useEnglishStore } from "@/stores/englishStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { matchesTranslation } from "@/lib/englishAnswerMatch";
import { cn } from "@/lib/utils";
import { SpeakButton } from "./SpeakButton";

export function FinalReviewPanel() {
  const session = useEnglishStore((s) => s.activeSession);
  const getSessionWords = useEnglishStore((s) => s.getSessionWords);
  const submitFinalReview = useEnglishStore((s) => s.submitFinalReview);

  const words = getSessionWords();
  const [index, setIndex] = React.useState(0);
  const answersRef = React.useRef<Record<string, string>>({});
  const [draft, setDraft] = React.useState("");
  const [checked, setChecked] = React.useState(false);
  const [wasCorrect, setWasCorrect] = React.useState(false);

  const word = words[index];
  const total = words.length;
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setDraft("");
    setChecked(false);
    setWasCorrect(false);
  }, [index, word?.id]);

  React.useEffect(() => {
    inputRef.current?.focus();
  }, [index, word?.id]);

  if (!session || session.phase !== "review" || !word) return null;

  const handleCheck = () => {
    if (!draft.trim() || checked) return;
    const ok = matchesTranslation(draft, word.translationRu);
    const nextAnswers = { ...answersRef.current, [word.id]: draft.trim() };
    answersRef.current = nextAnswers;
    setWasCorrect(ok);
    setChecked(true);
  };

  const handleNext = () => {
    if (!checked) return;
    const allAnswers = { ...answersRef.current, [word.id]: draft.trim() };
    answersRef.current = allAnswers;
    if (index + 1 >= total) {
      submitFinalReview(allAnswers);
      return;
    }
    setIndex((i) => i + 1);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Final test, {index + 1} of {total}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-1">
          <p className="text-2xl font-bold">{word.term}</p>
          <SpeakButton key={word.id} text={word.term} />
        </div>

        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            if (checked) handleNext();
            else handleCheck();
          }}
          readOnly={checked}
          placeholder="Translation in Russian"
          className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring read-only:opacity-60"
        />

        {!checked ? (
          <Button onClick={handleCheck} disabled={!draft.trim()}>
            Check
          </Button>
        ) : (
          <div className="space-y-3">
            <p
              className={cn(
                "text-sm font-medium",
                wasCorrect ? "text-green-600" : "text-destructive"
              )}
            >
              {wasCorrect ? "Correct!" : "Not quite."}
            </p>
            <div className="rounded-lg border bg-muted/40 px-3 py-2 text-sm">
              <p className="text-xs font-medium text-muted-foreground">Correct answer</p>
              <p className="mt-1 font-medium">{word.translationRu}</p>
              <p className="mt-1 text-muted-foreground">{word.term}</p>
            </div>
            <Button type="button" onClick={handleNext}>
              {index + 1 >= total ? "See results" : "Next"}
              <ChevronRight className="size-4" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
