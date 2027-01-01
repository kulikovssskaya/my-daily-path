"use client";

import * as React from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { postAI } from "@/lib/aiClient";
import { useEnglishStore } from "@/stores/englishStore";
import type { EnglishVocabWord } from "@/types";
import { SpeakButton } from "./SpeakButton";

/** Save a phrase to the same words the warm-up repeats. */
export function AddPhrase() {
  const addPhrase = useEnglishStore((s) => s.addPhrase);
  const [phrase, setPhrase] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState<{ term: string; translationRu: string }[]>([]);

  const add = async () => {
    if (!phrase.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await postAI<{ data: Omit<EnglishVocabWord, "id" | "createdAt"> }>(
        "/api/ai/english-phrase",
        { phrase }
      );
      if (addPhrase(data)) setSaved((s) => [...s, data]);
      else setError(`"${data.term}" is already in your words.`);
      setPhrase("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add the phrase.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          value={phrase}
          onChange={(e) => setPhrase(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void add();
          }}
          maxLength={80}
          placeholder="Phrase to remember"
          aria-label="Phrase to remember"
          className="min-w-0 flex-1 rounded-xl border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button variant="secondary" onClick={() => void add()} disabled={loading || !phrase.trim()}>
          {loading ? <Loader2 className="animate-spin" /> : <Plus />}
          Add
        </Button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {saved.length > 0 ? (
        <ul className="space-y-1 text-sm">
          {saved.map((w) => (
            <li key={w.term}>
              <span className="font-medium">{w.term}</span> <SpeakButton text={w.term} />{" "}
              <span className="text-muted-foreground">{w.translationRu}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
