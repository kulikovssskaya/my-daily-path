import type { JobApplication } from "@/types";
import { normalizeJobUrl, sameJobUrl } from "@/lib/jobUrl";

function richer(a: JobApplication, b: JobApplication): JobApplication {
  const preferBotId =
    a.id.startsWith("search-job-")
      ? a.id
      : b.id.startsWith("search-job-")
        ? b.id
        : a.id;
  const base = a.id === preferBotId ? a : b;
  const other = a.id === preferBotId ? b : a;
  const createdCandidates = [base.createdAt, other.createdAt].filter(Boolean) as string[];
  const createdAt =
    createdCandidates.length > 0
      ? createdCandidates.sort()[0]
      : base.createdAt ?? other.createdAt;

  return {
    ...other,
    ...base,
    id: preferBotId,
    company: base.company || other.company,
    role: base.role || other.role,
    description: base.description || other.description,
    url: base.url || other.url,
    source: base.source || other.source,
    coverLetter: base.coverLetter || other.coverLetter,
    notes: base.notes || other.notes,
    appliedAt: base.appliedAt || other.appliedAt,
    createdAt,
    updatedAt: new Date().toISOString(),
    status: mergedStatus(base, other),
  };
}

/**
 * base = bot (search-job-*) when present. Bot status comes from hh / the employer,
 * so it wins, except a manual interview/offer on top of a bot "applied"
 * (e.g. LinkedIn invite the bot can't see).
 */
function mergedStatus(base: JobApplication, other: JobApplication): JobApplication["status"] {
  if (!base.id.startsWith("search-job-")) {
    return statusRank(base.status) >= statusRank(other.status) ? base.status : other.status;
  }
  if (base.status === "applied" && (other.status === "interview" || other.status === "offer")) {
    return other.status;
  }
  return base.status;
}

function statusRank(s: JobApplication["status"]): number {
  const order: JobApplication["status"][] = [
    "applied",
    "interview",
    "offer",
    "rejected",
    "ignored",
  ];
  const i = order.indexOf(s);
  return i >= 0 ? i : 0;
}

/** Collapse applications that share the same vacancy URL. */
export function dedupeApplicationsByUrl(apps: JobApplication[]): JobApplication[] {
  const result: JobApplication[] = [];
  const indexByNorm = new Map<string, number>();

  for (const app of apps) {
    const key = normalizeJobUrl(app.url);
    if (!key) {
      result.push(app);
      continue;
    }
    const existingIdx = indexByNorm.get(key);
    if (existingIdx == null) {
      indexByNorm.set(key, result.length);
      result.push(app);
      continue;
    }
    result[existingIdx] = richer(result[existingIdx], app);
  }

  return result.sort(
    (a, b) =>
      new Date(b.updatedAt ?? b.appliedAt ?? b.createdAt ?? 0).getTime() -
      new Date(a.updatedAt ?? a.appliedAt ?? a.createdAt ?? 0).getTime()
  );
}

/** Merge incoming (e.g. bot) into local list, matching by id or normalized URL. */
export function mergeApplicationsByUrl(
  local: JobApplication[],
  incoming: JobApplication[]
): JobApplication[] {
  const map = new Map(local.map((a) => [a.id, a]));

  for (const app of incoming) {
    const byUrl = [...map.values()].find((a) => sameJobUrl(a.url, app.url));
    const byId = map.get(app.id);
    const existing = byUrl ?? byId;
    if (existing) {
      const merged = richer(existing, app);
      // Drop the old key if id changed (e.g. prefer search-job-*)
      if (merged.id !== existing.id) map.delete(existing.id);
      map.set(merged.id, merged);
    } else {
      map.set(app.id, app);
    }
  }

  return dedupeApplicationsByUrl([...map.values()]);
}

export function findApplicationByUrl(
  apps: JobApplication[],
  url: string | undefined | null
): JobApplication | undefined {
  return apps.find((a) => sameJobUrl(a.url, url));
}

/**
 * Statistics need only status, source and dates. Cover letters and descriptions stay in
 * the bot's own database: with them the store outgrew the 512 KB sync limit.
 */
export function slimBotApplication(app: JobApplication): JobApplication {
  if (!app.id.startsWith("search-job-")) return app;
  const { description: _d, coverLetter: _c, notes: _n, ...rest } = app;
  void _d;
  void _c;
  void _n;
  return rest;
}
