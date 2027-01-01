import {
  applyBlobsToLocal,
  collectLocalBlobs,
  SYNC_STORAGE_KEYS,
  type SyncPayload,
} from "@/lib/sync/client";
import {
  collectLocalBlobsForPush,
  hasFieldMerge,
  hasMeaningfulServerBlobs,
} from "@/lib/sync/blobUtils";
import { SYNC_BODY_HEADER, SYNC_KEY_HEADER } from "@/lib/sync/syncAuth";
import {
  getSeenCloudVersion,
  setLocalSyncMeta,
  setSeenCloudVersion,
} from "@/lib/sync/syncAuthClient";
import {
  flushPersistedStoresToLocalStorage,
  rehydrateAllStoresAsync,
} from "@/lib/sync/syncStoreFlush";
import {
  collectChangedBlobsForPush,
  fingerprintBlob,
  markBlobsPushed,
  readPushedHashes,
} from "@/lib/sync/syncTransfer";
import {
  emptySyncSummary,
  type SyncCloudSummary,
} from "@/lib/sync/syncSummary";

export type SyncResponse = SyncPayload & {
  needsKey?: boolean;
  optInRequired?: boolean;
  cloud?: boolean;
  /** Cloud has nothing newer than this device already holds. */
  notModified?: boolean;
  basedOnLatest?: boolean;
} & Partial<SyncCloudSummary>;

function syncHeaders(syncKey: string, extra?: HeadersInit): HeadersInit {
  return { [SYNC_KEY_HEADER]: syncKey, ...extra };
}

export async function fetchServerMeta(
  syncKey: string,
  timeoutMs = 15000
): Promise<SyncResponse | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const localUpdatedAt = getSeenCloudVersion();
    const res = await fetch("/api/sync?meta=1", {
      cache: "no-store",
      signal: controller.signal,
      headers: syncHeaders(
        syncKey,
        localUpdatedAt ? { "If-None-Match": `"${localUpdatedAt}"` } : undefined
      ),
    });
    clearTimeout(timer);

    if (res.status === 304) {
      return {
        updatedAt: localUpdatedAt ?? "",
        blobs: {},
        ...emptySyncSummary(),
      };
    }

    const data = (await res.json()) as SyncResponse;
    if (res.status === 401 && data.needsKey) return data;
    if (!res.ok) return null;
    return data;
  } catch {
    return null;
  }
}

export async function fetchServerState(
  syncKey: string,
  timeoutMs = 30000
): Promise<SyncResponse | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const localUpdatedAt = getSeenCloudVersion();
    const res = await fetch("/api/sync", {
      cache: "no-store",
      signal: controller.signal,
      headers: syncHeaders(
        syncKey,
        localUpdatedAt ? { "If-None-Match": `"${localUpdatedAt}"` } : undefined
      ),
    });
    clearTimeout(timer);

    if (res.status === 304) {
      return {
        updatedAt: localUpdatedAt ?? "",
        blobs: {},
        notModified: true,
      };
    }

    const data = (await res.json()) as SyncResponse;
    if (res.status === 401 && data.needsKey) return data;
    if (!res.ok) return null;
    return data;
  } catch {
    return null;
  }
}

/** Same limit as in /api/sync. One oversized store must not block the others. */
const MAX_BLOB_BYTES = 512 * 1024;

function dropOversized(blobs: ReturnType<typeof collectLocalBlobsForPush>) {
  return Object.fromEntries(
    Object.entries(blobs).filter(([, raw]) => new Blob([raw]).size <= MAX_BLOB_BYTES)
  ) as typeof blobs;
}

/** JSON shrinks several times under gzip, which saves Fast Origin Transfer. */
async function postBlobs(
  syncKey: string,
  blobs: ReturnType<typeof collectLocalBlobsForPush>,
  signal: AbortSignal
): Promise<Response> {
  const json = JSON.stringify({ blobs, baseUpdatedAt: getSeenCloudVersion() ?? undefined });
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  let body: BodyInit = json;
  if (typeof CompressionStream !== "undefined") {
    const stream = new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"));
    body = await new Response(stream).arrayBuffer();
    headers["Content-Type"] = "application/octet-stream";
    headers[SYNC_BODY_HEADER] = "gzip";
  }
  return fetch("/api/sync", {
    method: "POST",
    headers: { ...headers, ...syncHeaders(syncKey) },
    body,
    signal,
  });
}

type PushOptions = {
  /** Default true for auto-sync: only blobs that changed since last push. */
  onlyChanged?: boolean;
  timeoutMs?: number;
};

async function pushBlobs(
  syncKey: string,
  allBlobs: ReturnType<typeof collectLocalBlobsForPush>,
  timeoutMs: number
): Promise<SyncPayload | null> {
  const blobs = dropOversized(allBlobs);
  if (Object.keys(blobs).length === 0) return null;
  try {
    await rehydrateAllStoresAsync();
  } catch {
    /* ignore */
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await postBlobs(syncKey, blobs, controller.signal);
    clearTimeout(timer);
    if (!res.ok) return null;
    const saved = (await res.json()) as SyncResponse;
    markBlobsPushed(blobs);
    await settleAfterPush(syncKey, saved);
    return saved;
  } catch {
    return null;
  }
}

export async function pushToServer(
  syncKey: string,
  options: PushOptions | number = {}
): Promise<SyncPayload | null> {
  const opts: PushOptions =
    typeof options === "number" ? { timeoutMs: options } : options;
  const timeoutMs = opts.timeoutMs ?? 45000;
  const onlyChanged = opts.onlyChanged ?? true;

  flushPersistedStoresToLocalStorage();
  const blobs = onlyChanged
    ? collectChangedBlobsForPush()
    : collectLocalBlobsForPush();
  return pushBlobs(syncKey, blobs, timeoutMs);
}

export async function pushToServerDetailed(
  syncKey: string,
  timeoutMs = 45000
): Promise<
  | { ok: true; payload: SyncPayload }
  | { ok: false; reason: string }
> {
  flushPersistedStoresToLocalStorage();

  // Manual Up always sends the full meaningful snapshot.
  const blobs = dropOversized(collectLocalBlobsForPush());

  if (Object.keys(blobs).length === 0) {
    return { ok: false, reason: "Nothing to upload" };
  }

  try {
    await rehydrateAllStoresAsync();
  } catch {
    /* local rehydrate failure should not block upload */
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const res = await postBlobs(syncKey, blobs, controller.signal);
    clearTimeout(timer);

    let body: SyncResponse & { error?: string } = { updatedAt: "", blobs: {} };
    try {
      body = (await res.json()) as typeof body;
    } catch {
      /* ignore */
    }

    if (res.status === 401) return { ok: false, reason: "Wrong sync code" };
    if (res.status === 503) {
      return {
        ok: false,
        reason:
          "Cloud storage is not set up on this server",
      };
    }
    if (!res.ok) {
      return { ok: false, reason: body.error ?? `Server error (${res.status})` };
    }
    markBlobsPushed(blobs);
    await settleAfterPush(syncKey, body);
    return { ok: true, payload: body };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return {
        ok: false,
        reason: "The server took too long. Upload again.",
      };
    }
    return { ok: false, reason: "No connection. Check the internet and upload again." };
  }
}

/**
 * After an upload: if another device had written in between, the cloud now holds a
 * merge this device has not seen, so download it. Otherwise this version is ours.
 */
async function settleAfterPush(syncKey: string, saved: SyncResponse): Promise<void> {
  if (!saved.updatedAt) return;
  if (saved.basedOnLatest) {
    setSeenCloudVersion(saved.updatedAt);
    return;
  }
  const server = await fetchServerState(syncKey);
  if (server) await mergeServerBlobs(server);
}

async function mergeServerBlobs(server: SyncResponse): Promise<boolean> {
  if (!server.blobs || !hasMeaningfulServerBlobs(server.blobs)) return false;

  // Edits still waiting in a store must be in localStorage before we compare.
  flushPersistedStoresToLocalStorage();
  const local = collectLocalBlobs();
  const pushed = readPushedHashes();
  // No local edits since the last sync → the cloud copy is simply newer.
  const clean = new Set(
    SYNC_STORAGE_KEYS.filter((key) => {
      const raw = local[key];
      return !hasFieldMerge(key) && raw != null && pushed[key] === fingerprintBlob(raw);
    })
  );

  applyBlobsToLocal(server.blobs, true, (key) => clean.has(key));
  await rehydrateAllStoresAsync();
  flushPersistedStoresToLocalStorage();

  // Local now matches cloud — avoid re-uploading the same bytes.
  markBlobsPushed(server.blobs);
  const after = collectLocalBlobs();
  for (const key of clean) {
    // Rehydration may re-serialize the store, so remember the text as it is now.
    if (server.blobs[key] && after[key]) markBlobsPushed({ [key]: after[key] });
  }
  if (server.updatedAt) setSeenCloudVersion(server.updatedAt);
  return true;
}

/** Returning to the tab checks the cloud at most this often. Opening the app always checks. */
const VISIBLE_SYNC_MIN_MS = 5 * 60_000;
let lastVisibleSyncAt = 0;

/** Boot / tab focus: pull when cloud is newer; avoid pushing stale phone state back. */
export async function syncOnAppLoad(syncKey: string): Promise<{
  ok: boolean;
  authFailed?: boolean;
  pulled?: boolean;
  pushed?: boolean;
}> {
  const meta = await fetchServerMeta(syncKey);
  if (meta?.needsKey) return { ok: false, authFailed: true };
  lastVisibleSyncAt = Date.now();

  // Another device changed the cloud: take that in first. Local edits stay and are
  // uploaded by the store subscription in SyncGate.
  if (meta?.updatedAt && meta.updatedAt !== getSeenCloudVersion()) {
    const server = await fetchServerState(syncKey);
    if (server?.needsKey) return { ok: false, authFailed: true };
    if (server && hasMeaningfulServerBlobs(server.blobs)) {
      const pulled = await mergeServerBlobs(server);
      if (server.updatedAt) setLocalSyncMeta(server.updatedAt);
      return { ok: true, pulled, pushed: false };
    }
  }

  // Upload edits that did not make it out last time (no request if there are none).
  const saved = await pushToServer(syncKey, { onlyChanged: true });
  if (saved?.updatedAt) setLocalSyncMeta(saved.updatedAt);
  return { ok: true, pulled: false, pushed: Boolean(saved?.updatedAt) };
}

export async function syncOnVisible(syncKey: string): Promise<{
  ok: boolean;
  authFailed?: boolean;
  pulled?: boolean;
  pushed?: boolean;
}> {
  const now = Date.now();
  if (now - lastVisibleSyncAt < VISIBLE_SYNC_MIN_MS) {
    return { ok: true, pulled: false, pushed: false };
  }
  lastVisibleSyncAt = now;
  return syncOnAppLoad(syncKey);
}

/** Merge cloud → local, then push local → cloud. Safe for phone + PC. */
export async function runCloudSync(syncKey: string): Promise<{
  ok: boolean;
  authFailed?: boolean;
  pulled?: boolean;
  pushed?: boolean;
}> {
  const server = await fetchServerState(syncKey);
  if (server?.needsKey) return { ok: false, authFailed: true };

  const pulled = server ? await mergeServerBlobs(server) : false;
  const saved = await pushToServer(syncKey, { onlyChanged: false });

  if (saved?.updatedAt) {
    setLocalSyncMeta(saved.updatedAt);
    return { ok: true, pulled, pushed: true };
  }
  if (pulled && server?.updatedAt) setLocalSyncMeta(server.updatedAt);
  return { ok: true, pulled, pushed: false };
}

/** Download and merge cloud data (recovery / new device). */
export async function pullFromCloud(syncKey: string): Promise<{
  ok: boolean;
  authFailed?: boolean;
  pulled?: boolean;
  empty?: boolean;
}> {
  const server = await fetchServerState(syncKey);
  if (server?.needsKey) return { ok: false, authFailed: true };
  if (!server) return { ok: false };
  if (server.notModified) return { ok: true, pulled: false };
  if (!server.blobs || !hasMeaningfulServerBlobs(server.blobs)) {
    return { ok: true, empty: true };
  }
  await mergeServerBlobs(server);
  if (server.updatedAt) setLocalSyncMeta(server.updatedAt);
  return { ok: true, pulled: true };
}

export async function verifySyncKey(syncKey: string): Promise<boolean> {
  try {
    const res = await fetch("/api/sync?meta=1", {
      cache: "no-store",
      headers: syncHeaders(syncKey),
    });
    if (res.status === 401) return false;
    return res.ok || res.status === 304;
  } catch {
    return false;
  }
}
