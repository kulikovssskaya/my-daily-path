import { NextResponse } from "next/server";
import { guardAiRequest } from "@/lib/ai/aiAuthServer";
import { chatComplete } from "@/lib/ai/provider";
import { ENGLISH_PHRASE_SYSTEM } from "@/lib/ai/prompts";
import { englishVocabItemSchema, extractJson, stripNulls } from "@/lib/ai/schemas";

export const runtime = "nodejs";

/** Turns a phrase the learner heard into a flashcard. */
export async function POST(req: Request) {
  const denied = guardAiRequest(req);
  if (denied) return denied;

  const body = await req.json().catch(() => ({}));
  const phrase = typeof body?.phrase === "string" ? body.phrase.trim().slice(0, 80) : "";
  if (!phrase) return NextResponse.json({ error: "Enter a phrase." }, { status: 400 });

  try {
    const raw = await chatComplete(
      [
        { role: "system", content: ENGLISH_PHRASE_SYSTEM },
        { role: "user", content: `PHRASE: ${phrase}\nJSON only.` },
      ],
      { json: true, temperature: 0.3, maxTokens: 700 }
    );
    return NextResponse.json({ data: englishVocabItemSchema.parse(stripNulls(extractJson(raw))) });
  } catch {
    return NextResponse.json({ error: "AI is not available now. Try again in a minute." }, { status: 502 });
  }
}
