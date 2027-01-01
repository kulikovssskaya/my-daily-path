import { cn } from "@/lib/utils";

export interface Bar {
  key: string;
  label: string;
  value: number;
  /** Part of the value shown in the positive color, from the bottom. */
  part?: number;
  title?: string;
}

/** Bars on full-height tracks, so an empty period still reads as a chart. */
export function BarChart({
  data,
  height = 140,
  format = (v) => String(v),
  target,
}: {
  data: Bar[];
  height?: number;
  format?: (v: number) => string;
  target?: number;
}) {
  const max = Math.max(target ?? 0, 0.1, ...data.map((d) => d.value));
  return (
    <div>
      <div className="relative flex items-stretch gap-2" style={{ height }}>
        {data.map((d, i) => (
          <div
            key={d.key}
            title={d.title}
            className="relative flex flex-1 flex-col justify-end overflow-hidden rounded-lg bg-muted"
          >
            <div
              className={cn(
                "relative overflow-hidden rounded-lg",
                i === data.length - 1 ? "bg-primary" : "bg-primary/45"
              )}
              style={{
                height: `${(d.value / max) * 100}%`,
                minHeight: d.value > 0 ? 6 : 0,
              }}
            >
              {d.part && d.value > 0 ? (
                <div
                  className="absolute inset-x-0 bottom-0 bg-positive"
                  style={{ height: `${(d.part / d.value) * 100}%`, minHeight: 4 }}
                />
              ) : null}
            </div>
          </div>
        ))}
        {target ? (
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-foreground/40"
            style={{ bottom: `${(target / max) * 100}%` }}
          />
        ) : null}
      </div>
      <div className="mt-2 flex gap-2">
        {data.map((d) => (
          <div key={d.key} className="min-w-0 flex-1 text-center leading-tight">
            <div className="text-xs font-medium tabular-nums">
              {d.value > 0 ? format(d.value) : "\u00a0"}
            </div>
            <div className="text-[11px] text-muted-foreground">{d.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
