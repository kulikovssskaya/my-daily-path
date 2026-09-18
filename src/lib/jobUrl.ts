/** Canonical form for matching the same vacancy across paste vs bot sync. */
export function normalizeJobUrl(url: string | undefined | null): string {
  if (!url?.trim()) return "";
  try {
    const u = new URL(url.trim());
    u.hash = "";
    u.hostname = u.hostname.replace(/^www\./i, "").toLowerCase();
    // Drop common tracking / share params
    for (const key of [...u.searchParams.keys()]) {
      if (
        /^(utm_|fbclid|gclid|mc_|ref|source|from)/i.test(key) ||
        key === "si" ||
        key === "trk"
      ) {
        u.searchParams.delete(key);
      }
    }
    // Stable query order
    u.searchParams.sort();
    let path = u.pathname.replace(/\/+$/, "") || "/";
    // hh.ru vacancy aliases
    path = path.replace(/\/vacancy\/(\d+).*/i, "/vacancy/$1");
    // career.habr.com
    path = path.replace(/\/vacancies\/(\d+).*/i, "/vacancies/$1");
    // linkedin jobs
    path = path.replace(/\/jobs\/view\/(\d+).*/i, "/jobs/view/$1");
    return `${u.protocol}//${u.host}${path}${u.search}`;
  } catch {
    return url.trim().replace(/\/+$/, "").toLowerCase();
  }
}

export function sameJobUrl(
  a: string | undefined | null,
  b: string | undefined | null
): boolean {
  const na = normalizeJobUrl(a);
  const nb = normalizeJobUrl(b);
  return Boolean(na && nb && na === nb);
}
