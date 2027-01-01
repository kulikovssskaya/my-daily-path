"use client";

import * as React from "react";
import { Volume2 } from "lucide-react";
import { speakEnglish } from "@/lib/englishSpeech";
import { cn } from "@/lib/utils";

/** Reads English text aloud with the voice built into the browser. */
export function SpeakButton({ text, className }: { text: string; className?: string }) {
  const [supported, setSupported] = React.useState(false);
  const [playing, setPlaying] = React.useState(false);

  React.useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    setSupported(true);
    // Browsers load the voices on the first request; ask early, so the first click has them.
    window.speechSynthesis.getVoices();
    return () => window.speechSynthesis.cancel();
  }, []);

  if (!supported) return null;
  return (
    <button
      type="button"
      aria-label={`Listen: ${text}`}
      title="Listen"
      onClick={() => {
        setPlaying(true);
        speakEnglish(text, () => setPlaying(false));
      }}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-lg align-middle hover:bg-accent hover:text-primary",
        playing ? "text-primary" : "text-muted-foreground",
        className
      )}
    >
      <Volume2 className="size-4" />
    </button>
  );
}
