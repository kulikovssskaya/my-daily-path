"use client";

import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useDraft } from "@/hooks/useDraft";
import { postAI } from "@/lib/aiClient";
import type { EnglishFeedback } from "@/lib/ai/schemas";
import { ENGLISH_VIDEOS, parseYouTubeId, pickNext, type EnglishVideo } from "@/lib/englishLessons";
import { useEnglishStore } from "@/stores/englishStore";
import { AddPhrase } from "./AddPhrase";
import { AnswerBox } from "./AnswerBox";
import { FeedbackView } from "./FeedbackView";

export function VideoPanel({ onDone }: { onDone: () => void }) {
  const level = useEnglishStore((s) => s.settings.level);
  const addActivity = useEnglishStore((s) => s.addActivity);
  /** Videos opened before this one, for "Previous". */
  const [past, setPast] = React.useState<EnglishVideo[]>([]);
  const [video, setVideo] = React.useState<EnglishVideo>(() =>
    pickNext(ENGLISH_VIDEOS, useEnglishStore.getState().activities)
  );
  const [link, setLink] = React.useState("");
  const [linkError, setLinkError] = React.useState(false);
  const [answer, setAnswer] = useDraft("mdp-english-draft-video");
  const [feedback, setFeedback] = React.useState<EnglishFeedback | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const show = (v: EnglishVideo) => {
    setVideo(v);
    setFeedback(null);
    setError(null);
    setAnswer("");
  };

  const another = () => {
    const skip = [...past, video].map((v) => v.id);
    setPast([...past, video]);
    // All were shown: start the circle again, without the current one.
    const all = ENGLISH_VIDEOS.every((v) => skip.includes(v.id));
    show(pickNext(ENGLISH_VIDEOS, useEnglishStore.getState().activities, all ? [video.id] : skip));
  };

  const previous = () => {
    const last = past[past.length - 1];
    if (!last) return;
    setPast(past.slice(0, -1));
    show(last);
  };

  const openLink = () => {
    const id = parseYouTubeId(link);
    setLinkError(!id);
    if (!id) return;
    setPast([...past, video]);
    show(ENGLISH_VIDEOS.find((v) => v.id === id) ?? { id, title: "My video", channel: "", minutes: 0 });
    setLink("");
  };

  const check = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await postAI<{ data: EnglishFeedback }>("/api/ai/english-feedback", {
        kind: "video",
        level,
        topic: video.title,
        answer,
      });
      setFeedback(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not check the answer.");
    } finally {
      setLoading(false);
    }
  };

  const finish = () => {
    addActivity({ type: "video", ref: video.id, title: video.title });
    setAnswer("");
    onDone();
  };

  return (
    <Card>
      <CardContent className="space-y-6 pt-5">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold">{video.title}</h2>
              {video.channel ? (
                <p className="text-sm text-muted-foreground">
                  {video.channel}, {video.minutes} min
                </p>
              ) : null}
            </div>
            <div className="flex gap-1">
              {past.length > 0 ? (
                <Button size="sm" variant="ghost" onClick={previous}>
                  Previous
                </Button>
              ) : null}
              <Button size="sm" variant="ghost" onClick={another}>
                Another video
              </Button>
            </div>
          </div>
          <div className="aspect-video max-w-2xl overflow-hidden rounded-xl bg-muted">
            <iframe
              key={video.id}
              src={`https://www.youtube-nocookie.com/embed/${video.id}?cc_load_policy=1&cc_lang_pref=en&hl=en&rel=0`}
              title={video.title}
              className="size-full"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
          <div className="flex max-w-2xl gap-2">
            <input
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                setLinkError(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") openLink();
              }}
              placeholder="Or paste your YouTube link"
              aria-label="Your YouTube link"
              className="min-w-0 flex-1 rounded-xl border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <Button variant="secondary" onClick={openLink} disabled={!link.trim()}>
              Open
            </Button>
          </div>
          {linkError ? (
            <p className="text-sm text-destructive">This is not a link to a YouTube video.</p>
          ) : null}
        </div>

        <div className="space-y-3">
          <h3 className="font-medium">What was it about?</h3>
          {feedback ? (
            <>
              <p className="text-sm text-muted-foreground">{answer}</p>
              <FeedbackView feedback={feedback} />
            </>
          ) : (
            <AnswerBox
              value={answer}
              onChange={setAnswer}
              onSubmit={() => void check()}
              loading={loading}
              placeholder="2–3 sentences in English"
            />
          )}
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>

        <div className="space-y-3">
          <h3 className="font-medium">New phrases</h3>
          <AddPhrase />
        </div>

        <Button onClick={finish} disabled={!answer.trim()}>
          Finish
        </Button>
      </CardContent>
    </Card>
  );
}
