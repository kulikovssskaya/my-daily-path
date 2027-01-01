"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useMounted } from "@/hooks/useMounted";
import type { EnglishLessonType } from "@/types";
import { TalkPanel } from "./TalkPanel";
import { VideoPanel } from "./VideoPanel";
import { WordsLesson } from "./WordsLesson";

export function EnglishLesson({ type }: { type: EnglishLessonType }) {
  const router = useRouter();
  const mounted = useMounted();
  const onDone = React.useCallback(() => router.push("/english"), [router]);

  // Lessons read the saved state once when they open, so wait for the browser.
  if (!mounted) return <div className="h-64 animate-pulse rounded-2xl bg-card" />;
  if (type === "video") return <VideoPanel onDone={onDone} />;
  if (type === "talk") return <TalkPanel onDone={onDone} />;
  return <WordsLesson onDone={onDone} />;
}
