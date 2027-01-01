import { cn } from "@/lib/utils";

export interface Stat {
  label: string;
  value: string;
  /** Short context shown next to the label, e.g. "+12%". */
  note?: string;
}

/** Key numbers of a page in one quiet row. */
export function StatStrip({ stats, className }: { stats: Stat[]; className?: string }) {
  return (
    <dl
      className={cn(
        "grid grid-cols-2 gap-x-6 gap-y-5 sm:flex sm:flex-wrap sm:gap-x-12",
        className
      )}
    >
      {stats.map((s) => (
        <div key={s.label} className="flex flex-col-reverse">
          <dt className="mt-1 text-sm text-muted-foreground">
            {s.label}
            {s.note ? <span className="ml-1.5 text-foreground">{s.note}</span> : null}
          </dt>
          <dd className="text-3xl font-semibold leading-none tracking-tight tabular-nums">
            {s.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
