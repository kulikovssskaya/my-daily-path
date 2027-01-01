"use client";

import * as React from "react";
import { useScheduleStore } from "@/stores/scheduleStore";
import { useProgressStore } from "@/stores/progressStore";
import { useCareerStore } from "@/stores/careerStore";
import { useMemoryStore } from "@/stores/memoryStore";
import {
  buildExport,
  buildJournalMarkdown,
  exportFilename,
} from "@/lib/exportData";
import {
  mergeDiaryImport,
  parseImportFile,
  summarizeImport,
} from "@/lib/importData";
import { downloadTextFile } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function gatherExport() {
  const { events, habits } = useScheduleStore.getState();
  const { logs, tracks, reports, goal } = useProgressStore.getState();
  const { applications } = useCareerStore.getState();
  const memory = useMemoryStore.getState().snapshot();

  return buildExport({
    events,
    habits,
    logs,
    tracks,
    reports,
    goal,
    memory,
    applications,
  });
}

function applyMergedImport(merged: ReturnType<typeof mergeDiaryImport>) {
  // A restored item must be newer than its deletion mark, or the next sync removes it again.
  const { deletedEventIds, deletedHabitIds } = useScheduleStore.getState();
  const now = new Date().toISOString();
  const revive = <T extends { id: string }>(items: T[], deleted: Record<string, string>) =>
    items.map((x) => (deleted[x.id] ? { ...x, lastModifiedAt: now } : x));
  useScheduleStore.setState({
    events: revive(merged.events, deletedEventIds),
    habits: revive(merged.habits, deletedHabitIds),
  });
  useProgressStore.setState({
    logs: merged.logs,
    tracks: merged.tracks,
    reports: merged.reports,
    goal: merged.goal,
  });
  useCareerStore.setState({ applications: merged.applications });
  useMemoryStore.setState({
    goals: merged.memory.goals,
    values: merged.memory.values,
    constraints: merged.memory.constraints,
    preferences: merged.memory.preferences,
    learningPace: merged.memory.learningPace,
    notes: merged.memory.notes,
  });
}

export function BackupMenu() {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [copied, setCopied] = React.useState(false);
  const [importing, setImporting] = React.useState(false);
  const [importMsg, setImportMsg] = React.useState<string | null>(null);
  const [importErr, setImportErr] = React.useState<string | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const downloadJson = () => {
    downloadTextFile(
      exportFilename("json"),
      JSON.stringify(gatherExport(), null, 2),
      "application/json"
    );
  };

  const downloadMarkdown = () => {
    downloadTextFile(
      exportFilename("md"),
      buildJournalMarkdown(gatherExport()),
      "text/markdown"
    );
  };

  const copyJournal = async () => {
    await navigator.clipboard.writeText(buildJournalMarkdown(gatherExport()));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const onImportFile = async (file: File | undefined) => {
    if (!file) return;
    setImporting(true);
    setImportErr(null);
    setImportMsg(null);
    try {
      const raw = await file.text();
      const incoming = parseImportFile(raw);
      const local = {
        events: useScheduleStore.getState().events,
        habits: useScheduleStore.getState().habits,
        logs: useProgressStore.getState().logs,
        tracks: useProgressStore.getState().tracks,
        reports: useProgressStore.getState().reports,
        weeklyReports: useProgressStore.getState().weeklyReports,
        goal: useProgressStore.getState().goal,
        memory: useMemoryStore.getState().snapshot(),
        applications: useCareerStore.getState().applications,
      };
      const merged = mergeDiaryImport(local, incoming);
      applyMergedImport(merged);
      const summary = summarizeImport(merged, incoming);
      setImportMsg(`Imported ${summary.events} events and ${summary.logs} notes.`);
    } catch (e) {
      setImportErr(e instanceof Error ? e.message : "Import failed.");
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-50";

  return (
    <div ref={rootRef} className="relative">
      <Button
        size="sm"
        variant="secondary"
        aria-expanded={open}
        onClick={() => {
          setImportMsg(null);
          setImportErr(null);
          setOpen((v) => !v);
        }}
      >
        Backup
      </Button>
      {open ? (
        <div className="absolute right-0 top-full z-20 mt-2 w-56 rounded-xl border bg-background p-1.5 shadow-lg">
          <button type="button" className={item} onClick={downloadJson}>
            Download full backup
          </button>
          <button type="button" className={item} onClick={downloadMarkdown}>
            Download journal
          </button>
          <button type="button" className={item} onClick={() => void copyJournal()}>
            {copied ? "Journal copied" : "Copy journal"}
          </button>
          <button
            type="button"
            className={item}
            disabled={importing}
            onClick={() => fileRef.current?.click()}
          >
            {importing ? "Importing…" : "Restore from backup"}
          </button>
          {importMsg ? <p className="px-3 py-2 text-xs text-positive">{importMsg}</p> : null}
          {importErr ? <p className="px-3 py-2 text-xs text-destructive">{importErr}</p> : null}
        </div>
      ) : null}
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => void onImportFile(e.target.files?.[0])}
      />
    </div>
  );
}
