"use client";

import * as React from "react";
import { RefreshCw } from "lucide-react";
import { aiHeaders } from "@/lib/aiClient";
import { getStoredSyncKey } from "@/lib/sync/syncAuthClient";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCareerStore } from "@/stores/careerStore";

const DEFAULT_CHAT =
  typeof process.env.NEXT_PUBLIC_TELEGRAM_CHAT_ID === "string"
    ? process.env.NEXT_PUBLIC_TELEGRAM_CHAT_ID.trim()
    : "";

const SYNC_SINCE =
  typeof process.env.NEXT_PUBLIC_MONITOR_SYNC_SINCE === "string" &&
  process.env.NEXT_PUBLIC_MONITOR_SYNC_SINCE.trim()
    ? process.env.NEXT_PUBLIC_MONITOR_SYNC_SINCE.trim()
    : "2026-09-01";

const AUTO_SYNC_INTERVAL_MS = 24 * 60 * 60 * 1000;
const AUTO_SYNC_STAMP_KEY = "mdp-monitor-sync-at";

/** Daily pull of applications from the SearchJob bot, plus a manual button. */
export function MonitorSyncCard() {
  const settings = useCareerStore((s) => s.jobTrackerSettings);
  const setSettings = useCareerStore((s) => s.setJobTrackerSettings);
  const syncMonitor = useCareerStore((s) => s.syncMonitorApplications);
  const [syncing, setSyncing] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!settings.telegramChatId?.trim() && DEFAULT_CHAT) {
      setSettings({ telegramChatId: DEFAULT_CHAT });
    }
  }, [settings.telegramChatId, setSettings]);

  const chatId = settings.telegramChatId?.trim() || DEFAULT_CHAT;

  const syncFromMonitor = React.useCallback(async () => {
    if (!chatId) return false;
    if (!getStoredSyncKey()) {
      // The server gives applications only to the owner of the sync code.
      window.dispatchEvent(new Event("mdp-open-sync-setup"));
      return false;
    }
    setSyncing(true);
    setMsg(null);
    try {
      const res = await fetch(
        `/api/jobs/monitor-sync?chatId=${encodeURIComponent(chatId)}`,
        { headers: aiHeaders() }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Sync failed");
      const apps = json.applications ?? [];
      const since = typeof json.since === "string" ? json.since : SYNC_SINCE;
      syncMonitor(apps, since);
      setMsg(`${apps.length} applications updated`);
      return true;
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not update applications");
      return false;
    } finally {
      setSyncing(false);
    }
  }, [chatId, syncMonitor]);

  // 2026-11-07: Vercel Hobby paused the project over usage. Each bot sync changed
  // the career store and re-uploaded the whole blob (incl. CV PDFs) every minute.
  // Auto-sync now runs at most once per AUTO_SYNC_INTERVAL_MS; "Sync now" is manual.
  React.useEffect(() => {
    if (!chatId || !getStoredSyncKey()) return;
    let last = 0;
    try {
      last = Number(localStorage.getItem(AUTO_SYNC_STAMP_KEY) ?? 0) || 0;
    } catch {
      last = 0;
    }
    if (Date.now() - last < AUTO_SYNC_INTERVAL_MS) return;
    try {
      localStorage.setItem(AUTO_SYNC_STAMP_KEY, String(Date.now()));
    } catch {
      /* storage unavailable: still sync once for this page load */
    }
    // A failed attempt must not block the next one for a whole day.
    void syncFromMonitor().then((ok) => {
      if (ok) return;
      try {
        localStorage.removeItem(AUTO_SYNC_STAMP_KEY);
      } catch {
        /* ignore */
      }
    });
  }, [chatId, syncFromMonitor]);

  if (!chatId) return null;

  return (
    <div className="flex items-center gap-3">
      <Button
        size="sm"
        variant="ghost"
        className="-ml-3 text-muted-foreground"
        disabled={syncing}
        onClick={() => void syncFromMonitor()}
      >
        <RefreshCw className={cn(syncing && "animate-spin")} />
        {syncing ? "Updating…" : "Update from the bot"}
      </Button>
      {msg ? <span className="text-xs text-muted-foreground">{msg}</span> : null}
    </div>
  );
}
