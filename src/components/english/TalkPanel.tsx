"use client";

import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useDraft } from "@/hooks/useDraft";
import { postAI } from "@/lib/aiClient";
import type { EnglishFeedback } from "@/lib/ai/schemas";
import { ENGLISH_SITUATIONS, pickNext, type EnglishSituation } from "@/lib/englishLessons";
import { shuffled } from "@/lib/englishVocabMix";
import { cn } from "@/lib/utils";
import { useEnglishStore } from "@/stores/englishStore";
import type { EnglishVocabWord } from "@/types";
import { AddPhrase } from "./AddPhrase";
import { AnswerBox } from "./AnswerBox";
import { FeedbackView } from "./FeedbackView";

const TURNS = 3;

interface Turn {
  answer: string;
  feedback: EnglishFeedback;
}

/** Three words learned lately, to use in the conversation. */
function wordsToUse(): EnglishVocabWord[] {
  const { srs, vocabulary } = useEnglishStore.getState();
  const recent = Object.values(srs)
    .sort((a, b) => (b.lastReviewedAt ?? "").localeCompare(a.lastReviewedAt ?? ""))
    .slice(0, 20)
    .map((r) => vocabulary.find((w) => w.id === r.wordId))
    .filter((w): w is EnglishVocabWord => Boolean(w));
  return shuffled(recent).slice(0, 3);
}

export function TalkPanel({ onDone }: { onDone: () => void }) {
  const level = useEnglishStore((s) => s.settings.level);
  const addActivity = useEnglishStore((s) => s.addActivity);
  const [skipped, setSkipped] = React.useState<string[]>([]);
  const [situation, setSituation] = React.useState<EnglishSituation>(() =>
    pickNext(ENGLISH_SITUATIONS, useEnglishStore.getState().activities)
  );
  const [words] = React.useState(wordsToUse);
  const [turns, setTurns] = React.useState<Turn[]>([]);
  const [answer, setAnswer] = useDraft("mdp-english-draft-talk");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const another = () => {
    const skip = [...skipped, situation.id];
    const next = skip.length >= ENGLISH_SITUATIONS.length ? [situation.id] : skip;
    setSkipped(next);
    setSituation(pickNext(ENGLISH_SITUATIONS, useEnglishStore.getState().activities, next));
    setAnswer("");
    setError(null);
  };

  const check = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await postAI<{ data: EnglishFeedback }>("/api/ai/english-feedback", {
        kind: "talk",
        level,
        topic: situation.text,
        role: situation.role,
        dialog: turns.flatMap((t) => [
          { from: "me", text: t.answer },
          { from: "ai", text: t.feedback.reply },
        ]),
        answer,
      });
      setTurns((t) => [...t, { answer: answer.trim(), feedback: data }]);
      setAnswer("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not check the answer.");
    } finally {
      setLoading(false);
    }
  };

  const finish = () => {
    addActivity({ type: "talk", ref: situation.id, title: situation.text });
    setAnswer("");
    onDone();
  };

  const said = [...turns.map((t) => t.answer), answer].join(" ").toLowerCase();
  const over = turns.length >= TURNS;

  return (
    <Card>
      <CardContent className="space-y-6 pt-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="max-w-xl text-lg font-semibold leading-snug">{situation.text}</h2>
          {turns.length === 0 ? (
            <Button size="sm" variant="ghost" onClick={another} disabled={loading}>
              Another situation
            </Button>
          ) : null}
        </div>

        {words.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Try to use</span>
            {words.map((w) => (
              <span
                key={w.id}
                title={w.translationRu}
                className={cn(
                  "rounded-lg px-2.5 py-1",
                  said.includes(w.term.toLowerCase())
                    ? "bg-positive/15 text-positive"
                    : "bg-muted"
                )}
              >
                {w.term}
              </span>
            ))}
          </div>
        ) : null}

        {turns.map((t, i) => (
          <div key={i} className="space-y-3">
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl bg-accent px-4 py-2.5 text-sm text-accent-foreground">
              {t.answer}
            </p>
            <FeedbackView feedback={t.feedback} />
            {t.feedback.reply && i + 1 < TURNS ? (
              <p className="w-fit max-w-[85%] rounded-2xl bg-muted px-4 py-2.5 text-sm">
                {t.feedback.reply}
              </p>
            ) : null}
          </div>
        ))}

        {!over ? (
          <AnswerBox
            value={answer}
            onChange={setAnswer}
            onSubmit={() => void check()}
            loading={loading}
            placeholder="Your answer in English"
          />
        ) : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        {turns.length > 0 ? (
          <div className="space-y-3">
            <h3 className="font-medium">New phrases</h3>
            <AddPhrase />
          </div>
        ) : null}

        {turns.length > 0 || error ? (
          <Button
            variant={over ? "default" : "outline"}
            onClick={finish}
            disabled={loading || (turns.length === 0 && !answer.trim())}
          >
            Finish
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
