import { NextResponse } from "next/server";
import { verifySyncRequest } from "@/lib/sync/syncAuthServer";
import { getTelegramApplications } from "@/lib/telegram/store";

export const runtime = "nodejs";

/** Pull applications added via Telegram bot into the web dashboard. */
export async function GET(req: Request) {
  if (!verifySyncRequest(req)) {
    return NextResponse.json({ error: "Sync code required", needsKey: true }, { status: 401 });
  }

  const chatId = new URL(req.url).searchParams.get("chatId")?.trim();
  if (!chatId) {
    return NextResponse.json({ error: "chatId required" }, { status: 400 });
  }

  const applications = await getTelegramApplications(chatId);
  return NextResponse.json({ applications });
}
