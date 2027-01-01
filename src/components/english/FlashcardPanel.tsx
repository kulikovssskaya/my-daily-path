"use client";

import * as React from "react";
import { ChevronRight } from "lucide-react";
import { useEnglishStore } from "@/stores/englishStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ENGLISH_CATEGORY_LABELS } from "@/lib/englishConstants";
import type { EnglishVocabWord } from "@/types";
import { SpeakButton } from "./SpeakButton";

function StudyWordRow({
  word,
  index,
}: {
  word: EnglishVocabWord;
  index: number;
}) {
  return (
    <div className="rounded-xl border p-4">
      <div className="flex items-start gap-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
          {index + 1}
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="flex items-center gap-1 text-lg font-bold">
                {word.term}
                <SpeakButton text={word.term} />
              </p>
              <p className="text-base font-medium text-primary">{word.translationRu}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                {ENGLISH_CATEGORY_LABELS[word.category]}
              </span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                {word.difficulty}
              </span>
            </div>
          </div>

          <p className="text-sm text-muted-foreground">{word.definition}</p>
          <p className="flex items-center gap-1 text-sm italic">
            &ldquo;{word.example}&rdquo;
            <SpeakButton text={word.example} />
          </p>
        </div>
      </div>
    </div>
  );
}

export function FlashcardPanel() {
  const session = useEnglishStore((s) => s.activeSession);
  const getSessionWords = useEnglishStore((s) => s.getSessionWords);
  const finishStudyCard = useEnglishStore((s) => s.finishStudyCard);

  const words = getSessionWords();
  const total = words.length;

  if (!session || session.phase !== "flashcards" || total === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Read the words</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {words.map((word, index) => (
          <StudyWordRow
            key={word.id}
            word={word}
            index={index}
          />
        ))}

        <div className="flex justify-end border-t pt-4">
          <Button onClick={() => finishStudyCard()}>
            Continue to matching
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
