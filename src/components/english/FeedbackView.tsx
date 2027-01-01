import type { EnglishFeedback } from "@/lib/ai/schemas";
import { SpeakButton } from "./SpeakButton";

export function FeedbackView({ feedback }: { feedback: EnglishFeedback }) {
  return (
    <div className="space-y-3 text-sm">
      {feedback.corrections.length > 0 ? (
        <ul className="space-y-2">
          {feedback.corrections.map((c, i) => (
            <li key={i} className="rounded-xl bg-background p-3">
              <p>
                <s className="text-destructive">{c.original}</s>{" "}
                <span className="font-medium text-positive">{c.fixed}</span>
              </p>
              {c.noteRu ? <p className="mt-1 text-muted-foreground">{c.noteRu}</p> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-medium text-positive">No mistakes.</p>
      )}
      <div>
        <p className="text-xs text-muted-foreground">More natural</p>
        <p className="mt-0.5">
          {feedback.natural} <SpeakButton text={feedback.natural} />
        </p>
      </div>
    </div>
  );
}
