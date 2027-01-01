"use client";

import * as React from "react";
import { useEnglishStore } from "@/stores/englishStore";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { EnglishVocabWord } from "@/types";
import { SpeakButton } from "./SpeakButton";

/** Old words before new ones: recall first, then look at the answer. */
export function WarmupPanel({
  words,
  onDone,
}: {
  words: EnglishVocabWord[];
  onDone: () => void;
}) {
  const reviewWord = useEnglishStore((s) => s.reviewWord);
  const [index, setIndex] = React.useState(0);
  const [shown, setShown] = React.useState(false);
  const word = words[index];
  if (!word) return null;

  const rate = (known: boolean) => {
    reviewWord(word.id, known);
    setShown(false);
    if (index + 1 >= words.length) onDone();
    else setIndex(index + 1);
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">
          Repeat, {index + 1} of {words.length}
        </CardTitle>
        <Button size="sm" variant="ghost" onClick={onDone}>
          Skip
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="flex items-center gap-1 text-2xl font-semibold">
            {word.term}
            <SpeakButton key={word.id} text={word.term} />
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{word.example}</p>
        </div>
        {shown ? (
          <>
            <p className="text-lg text-primary">{word.translationRu}</p>
            <div className="flex gap-2">
              <Button onClick={() => rate(true)}>I knew it</Button>
              <Button variant="outline" onClick={() => rate(false)}>
                I forgot
              </Button>
            </div>
          </>
        ) : (
          <Button onClick={() => setShown(true)}>Show translation</Button>
        )}
      </CardContent>
    </Card>
  );
}
