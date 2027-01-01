"use client";

import * as React from "react";
import { Loader2, Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSpeechInput } from "@/hooks/useSpeechInput";

const MAX_LENGTH = 1500;

/** Text answer with optional dictation. */
export function AnswerBox({
  value,
  onChange,
  onSubmit,
  loading,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  loading: boolean;
  placeholder: string;
}) {
  const valueRef = React.useRef(value);
  valueRef.current = value;
  const speech = useSpeechInput((text) => {
    const next = [valueRef.current.trim(), text].filter(Boolean).join(" ").slice(0, MAX_LENGTH);
    valueRef.current = next;
    onChange(next);
  });

  const submit = () => {
    if (!value.trim() || loading) return;
    speech.stop();
    onSubmit();
  };

  return (
    <div className="space-y-2">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit();
        }}
        rows={4}
        maxLength={MAX_LENGTH}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full resize-y rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex items-center gap-2">
        <Button onClick={submit} disabled={loading || !value.trim()}>
          {loading ? <Loader2 className="animate-spin" /> : null}
          Check
        </Button>
        {speech.supported ? (
          <Button
            variant={speech.listening ? "destructive" : "outline"}
            aria-pressed={speech.listening}
            onClick={speech.listening ? speech.stop : speech.start}
          >
            {speech.listening ? <Square /> : <Mic />}
            {speech.listening ? "Stop" : "Speak"}
          </Button>
        ) : null}
      </div>
      {speech.error ? <p className="text-sm text-destructive">{speech.error}</p> : null}
    </div>
  );
}
