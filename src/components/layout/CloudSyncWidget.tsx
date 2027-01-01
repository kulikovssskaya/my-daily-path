"use client";

import * as React from "react";
import { Cloud, Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SyncKeySetup } from "@/components/layout/SyncKeySetup";
import {
  disableSync,
  enableSync,
  getStoredSyncKey,
  isSyncEnabled,
} from "@/lib/sync/syncAuthClient";
import {
  pullFromCloud,
  pushToServerDetailed,
  runCloudSync,
  verifySyncKey,
} from "@/lib/sync/syncRunner";
import { cn } from "@/lib/utils";

export function CloudSyncWidget({ collapsed }: { collapsed?: boolean }) {
  const [enabled, setEnabled] = React.useState(false);
  const [showSetup, setShowSetup] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);

  React.useEffect(() => {
    setEnabled(isSyncEnabled());
  }, []);

  React.useEffect(() => {
    const open = () => setShowSetup(true);
    window.addEventListener("mdp-open-sync-setup", open);
    return () => window.removeEventListener("mdp-open-sync-setup", open);
  }, []);

  const syncKey = () => getStoredSyncKey();

  const onKeySaved = React.useCallback(async (code: string) => {
    if (!(await verifySyncKey(code))) {
      setToast("Wrong code");
      return;
    }
    enableSync(code);
    setEnabled(true);
    setShowSetup(false);
    window.dispatchEvent(new Event("mdp-sync-enabled"));
    setBusy(true);
    const result = await pullFromCloud(code);
    setBusy(false);
    if (result.pulled) window.location.reload();
    else setToast(result.empty ? "Cloud is empty — upload from your PC first" : null);
  }, []);

  const runPull = React.useCallback(async () => {
    const key = syncKey();
    if (!key) return;
    setBusy(true);
    const r = await pullFromCloud(key);
    setBusy(false);
    if (r.authFailed) setToast("Wrong code");
    else if (r.pulled) window.location.reload();
    else if (!r.ok) setToast("No connection to the cloud");
    else setToast(r.empty ? "Cloud is empty — upload from your PC first" : "Up to date");
  }, []);

  const runPush = React.useCallback(async () => {
    const key = syncKey();
    if (!key) return;
    setBusy(true);
    const result = await pushToServerDetailed(key);
    setBusy(false);
    if (result.ok) {
      setToast("Uploaded");
    } else {
      setToast(result.reason);
    }
  }, []);

  const runFullSync = React.useCallback(async () => {
    const key = syncKey();
    if (!key) return;
    setBusy(true);
    const r = await runCloudSync(key);
    setBusy(false);
    if (r.authFailed) setToast("Wrong code");
    else if (r.pulled) window.location.reload();
    else setToast("Up to date");
  }, []);

  if (collapsed) {
    return (
      <>
        {showSetup && (
          <SyncKeySetup onSaved={(k) => void onKeySaved(k)} onCancel={() => setShowSetup(false)} />
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Sync"
          onClick={() => (enabled ? void runFullSync() : setShowSetup(true))}
        >
          <Cloud className={cn("size-4", enabled && "text-green-600")} />
        </Button>
      </>
    );
  }

  return (
    <>
      {showSetup && (
        <SyncKeySetup onSaved={(k) => void onKeySaved(k)} onCancel={() => setShowSetup(false)} />
      )}
      <div className="px-3 py-2">
        <div className="mb-1.5 flex items-center justify-between">
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Cloud className={cn("size-3", enabled && "text-green-600")} />
            Sync
            {enabled && (
              <span className="text-[10px] opacity-70">
                on
              </span>
            )}
          </div>
          {enabled && (
            <button
              type="button"
              className="text-[10px] text-muted-foreground underline"
              onClick={() => {
                disableSync();
                setEnabled(false);
                setToast(null);
              }}
            >
              Turn off
            </button>
          )}
        </div>

        {!enabled ? (
          <Button
            type="button"
            size="sm"
            className="h-7 w-full text-xs"
            onClick={() => setShowSetup(true)}
          >
            Turn on sync
          </Button>
        ) : (
          <div className="flex gap-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 flex-1 px-2 text-xs"
              disabled={busy}
              title="Download from cloud" aria-label="Download from cloud"
              onClick={() => void runPull()}
            >
              <Download className="size-3" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 flex-1 px-2 text-xs"
              disabled={busy}
              title="Upload to cloud" aria-label="Upload to cloud"
              onClick={() => void runPush()}
            >
              <Upload className="size-3" />
            </Button>
          </div>
        )}

        {toast && (
          <p className="mt-1 text-xs text-muted-foreground">{toast}</p>
        )}
      </div>
    </>
  );
}
