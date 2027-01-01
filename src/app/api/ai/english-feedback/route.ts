import { NextResponse } from "next/server";
import { z } from "zod";
import { guardAiRequest } from "@/lib/ai/aiAuthServer";
import { chatComplete } from "@/lib/ai/provider";
import { ENGLISH_FEEDBACK_SYSTEM, buildEnglishFeedbackUserMessage } from "@/lib/ai/prompts";
import { englishFeedbackSchema, extractJson, stripNulls } from "@/lib/ai/schemas";

export const runtime = "nodejs";

const requestSchema = z.object({
  kind: z.enum(["video", "talk"]),
  level: z.string().max(10).default("B1-B2"),
  topic: z.string().min(1).max(300),
  role: z.string().max(200).optional(),
  dialog: z
    .array(z.object({ from: z.enum(["ai", "me"]), text: z.string().max(1500) }))
    .max(10)
    .optional(),
  answer: z.string().trim().min(1).max(1500),
});

/** No offline fallback here: made-up feedback would be worse than an honest error. */
export async function POST(req: Request) {
  const denied = guardAiRequest(req);
  if (denied) return denied;

  const input = requestSchema.safeParse(await req.json().catch(() => null));
  if (!input.success) {
    return NextResponse.json({ error: "Write an answer first (up to 1500 characters)." }, { status: 400 });
  }

  try {
    const raw = await chatComplete(
      [
        { role: "system", content: ENGLISH_FEEDBACK_SYSTEM },
        { role: "user", content: buildEnglishFeedbackUserMessage(input.data) },
      ],
      { json: true, temperature: 0.4, maxTokens: 1500 }
    );
    return NextResponse.json({ data: englishFeedbackSchema.parse(stripNulls(extractJson(raw))) });
  } catch {
    return NextResponse.json(
      { error: "AI is not available now. Your answer is kept, check it again in a minute." },
      { status: 502 }
    );
  }
}
